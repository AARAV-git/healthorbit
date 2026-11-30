"""GET /doses/today, POST /doses/{id}/taken, POST /doses/{id}/missed - the patient's daily list.

Dose id exposed to clients = the table sort key with '#' replaced by '~'.
"""
from datetime import date
from urllib.parse import unquote

from common import audit, db, notify
from common.auth import assert_patient_access, current_user, require_role
from common.constants import DoseStatus, Role, ist_date, ist_day_bounds_utc, iso_utc, now_utc
from common.responses import ApiError, api, ok, parse_body, path_param, query_param, route
from common.validators import validate_date, validate_reason_code

_PUBLIC = ("scheduledAt", "prescriptionId", "medId", "medName", "qty", "strength", "form", "instructions", "status", "takenAt", "reasonCode", "reasonNote")


def view(d: dict) -> dict:
    out = {k: d[k] for k in _PUBLIC if k in d}
    out["id"] = d["sk"].replace("#", "~")
    return out


def _own_dose(user, raw_id):
    sk = unquote(raw_id).replace("~", "#")
    key = {"patientId": user["userId"], "sk": sk}
    dose = db.get_item("dose-events", key, consistent=True)
    if not dose:
        raise ApiError(404, "DOSE_NOT_FOUND")
    return key, dose


@api
def handler(event, context):
    method, resource = route(event)

    if (method, resource) == ("GET", "/doses/today"):
        user = current_user(event)
        patient_id = query_param(event, "patientId", user["userId"])
        assert_patient_access(user["userId"], patient_id)      # caretakers may view, with consent
        day = query_param(event, "date") or ist_date(now_utc())
        start, end = ist_day_bounds_utc(day)
        rows = db.query("dose-events", db.Key("patientId").eq(patient_id) & db.Key("sk").between(start, end + "~"))
        if patient_id != user["userId"]:
            audit.record(patient_id, user["userId"], "DOSES_VIEWED", {"date": day})
        return ok({"date": day, "doses": [view(r) for r in rows]})

    if (method, resource) == ("GET", "/patients/{patientId}/doses"):
        user = current_user(event)
        patient_id = path_param(event, "patientId")
        assert_patient_access(user["userId"], patient_id)
        today = ist_date(now_utc())
        frm, to = query_param(event, "from") or today, query_param(event, "to") or today
        validate_date(frm, "from"); validate_date(to, "to")
        if to < frm or (date.fromisoformat(to) - date.fromisoformat(frm)).days > 62:
            raise ApiError(400, "VALIDATION_ERROR", "Range must be 0-62 days and 'to' must not be before 'from'")
        rows = db.query("dose-events", db.Key("patientId").eq(patient_id) &
                        db.Key("sk").between(ist_day_bounds_utc(frm)[0], ist_day_bounds_utc(to)[1] + "~"))
        if patient_id != user["userId"]:
            audit.record(patient_id, user["userId"], "DOSES_VIEWED", {"from": frm, "to": to})
        return ok({"doses": [view(r) for r in rows]})

    user = require_role(event, Role.PATIENT)
    key, dose = _own_dose(user, path_param(event, "id"))
    now = iso_utc(now_utc())

    if (method, resource) == ("POST", "/doses/{id}/taken"):
        try:
            updated = db.update_item("dose-events", key, "SET #s = :t, takenAt = :now REMOVE pendingKey",
                                     {":t": DoseStatus.TAKEN, ":now": now, ":sch": DoseStatus.SCHEDULED},
                                     {"#s": "status"}, condition="#s = :sch")
        except db.ConditionFailed:
            raise ApiError(409, "ALREADY_RESOLVED", f"Dose is already {dose['status']}")
        return ok(view(updated))

    if (method, resource) == ("POST", "/doses/{id}/missed"):
        body = parse_body(event)
        reason = validate_reason_code(body.get("reasonCode"))
        sets = ["#s = :m", "reasonCode = :r", "respondedAt = :now"]
        values = {":m": DoseStatus.MISSED, ":r": reason, ":now": now, ":sch": DoseStatus.SCHEDULED}
        if body.get("reasonNote"):
            sets.append("reasonNote = :note")
            values[":note"] = str(body["reasonNote"])[:500]
        # Allowed from SCHEDULED, or from an auto-MISSED dose that has no reason yet.
        try:
            updated = db.update_item("dose-events", key, "SET " + ", ".join(sets) + " REMOVE pendingKey", values,
                                     {"#s": "status"},
                                     condition="#s = :sch OR (#s = :m AND attribute_not_exists(reasonCode))")
        except db.ConditionFailed:
            raise ApiError(409, "ALREADY_RESOLVED", f"Dose is already {dose['status']}")
        if not updated.get("alertSent"):
            notify.invoke_fanout(user["userId"], key["sk"])
        return ok(view(updated))

    raise ApiError(404, "NOT_FOUND")
