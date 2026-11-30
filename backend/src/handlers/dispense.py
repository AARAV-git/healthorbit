"""Pharmacist dispensing.

POST /patients/{patientId}/dispense   log a dispensed medicine
GET  /patients/{patientId}/dispense   history for one patient (patient or ACTIVE link)
GET  /dispense                        everything this pharmacy dispensed (pharmacist)
GET  /dispense/refills-due            latest supply per patient+medicine due within 3 days (pharmacist)
"""
import uuid
from datetime import date, timedelta

from common import audit, db
from common.auth import assert_patient_access, current_user, require_role
from common.constants import REFILL_WARNING_DAYS, Relation, Role, ist_date, iso_utc, now_utc, parse_iso
from common.responses import ApiError, api, created, ok, parse_body, path_param, route
from common.validators import require_fields, validate_date


def _with_refill(rec: dict) -> dict:
    due = date.fromisoformat(ist_date(parse_iso(rec["dispensedAt"]))) + timedelta(days=int(rec["daysSupply"]))
    days_left = (due - date.fromisoformat(ist_date(now_utc()))).days
    return {**rec, "refillDueOn": due.isoformat(), "daysUntilRefill": days_left}


def _pharmacy_id(user_id: str) -> str:
    profile = db.get_item("users", {"userId": user_id}) or {}
    if not profile.get("orgId"):
        raise ApiError(400, "NO_PHARMACY", "Your account is not linked to a pharmacy yet")
    return profile["orgId"]


def _pharmacy_records(user_id: str) -> list:
    """Newest first, flagged with isLatest / refillDue, and patient names attached."""
    recs = db.query("dispense-records", db.Key("pharmacyId").eq(_pharmacy_id(user_id)), index="pharmacy-index", scan_forward=False)
    latest, names, out = {}, {}, []
    for r in recs:
        latest.setdefault((r["patientId"], r["medId"]), r["sk"])
    for r in recs:
        v = _with_refill(r)
        v["isLatest"] = latest[(r["patientId"], r["medId"])] == r["sk"]
        v["refillDue"] = v["isLatest"] and v["daysUntilRefill"] <= REFILL_WARNING_DAYS
        if r["patientId"] not in names:
            names[r["patientId"]] = (db.get_item("users", {"userId": r["patientId"]}) or {}).get("name")
        v["patientName"] = names[r["patientId"]]
        out.append(v)
    return out


@api
def handler(event, context):
    method, resource = route(event)

    if (method, resource) == ("POST", "/patients/{patientId}/dispense"):
        ph = require_role(event, Role.PHARMACIST)
        patient_id = path_param(event, "patientId")
        body = parse_body(event)
        require_fields(body, ["prescriptionId", "medId", "qty", "daysSupply"])
        assert_patient_access(ph["userId"], patient_id, relations=(Relation.PHARMACIST,))
        pharmacy_id = _pharmacy_id(ph["userId"])
        presc = db.get_item("prescriptions", {"patientId": patient_id, "prescriptionId": body["prescriptionId"]})
        if not presc:
            raise ApiError(404, "PRESCRIPTION_NOT_FOUND")
        med = next((m for m in presc["medications"] if m["medId"] == body["medId"]), None)
        if not med:
            raise ApiError(400, "VALIDATION_ERROR", "medId is not part of this prescription")
        if not isinstance(body["daysSupply"], int) or body["daysSupply"] < 1:
            raise ApiError(400, "VALIDATION_ERROR", "daysSupply must be a positive integer")
        now = iso_utc(now_utc())
        rid = uuid.uuid4().hex[:8]
        rec = {"patientId": patient_id, "sk": f"{now}#{rid}", "recordId": rid, "dispensedAt": now,
               "pharmacistId": ph["userId"], "pharmacyId": pharmacy_id, "prescriptionId": body["prescriptionId"],
               "medId": body["medId"], "medName": med["name"], "qty": body["qty"], "daysSupply": body["daysSupply"],
               "batchNo": body.get("batchNo"),
               "expiresOn": validate_date(body["expiresOn"], "expiresOn") if body.get("expiresOn") else None}
        db.put_item("dispense-records", rec)
        audit.record(patient_id, ph["userId"], "MEDICINE_DISPENSED", {"medId": body["medId"]})
        return created(_with_refill(rec))

    if (method, resource) == ("GET", "/patients/{patientId}/dispense"):
        user = current_user(event)
        patient_id = path_param(event, "patientId")
        assert_patient_access(user["userId"], patient_id)
        recs = [_with_refill(r) for r in db.query("dispense-records", db.Key("patientId").eq(patient_id), scan_forward=False)]
        if user["userId"] != patient_id:
            audit.record(patient_id, user["userId"], "DISPENSE_VIEWED")
        return ok({"records": recs})

    if (method, resource) == ("GET", "/dispense"):
        ph = require_role(event, Role.PHARMACIST)
        return ok({"records": _pharmacy_records(ph["userId"])})

    if (method, resource) == ("GET", "/dispense/refills-due"):
        ph = require_role(event, Role.PHARMACIST)
        due = sorted((r for r in _pharmacy_records(ph["userId"]) if r["refillDue"]), key=lambda r: r["refillDueOn"])
        return ok({"records": due})

    raise ApiError(404, "NOT_FOUND")
