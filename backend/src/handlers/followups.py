"""POST/GET /patients/{patientId}/followups - doctor's monthly follow-up notes with an adherence snapshot."""
import uuid

from common import audit, db
from common.auth import assert_patient_access, current_user, require_role
from common.constants import Relation, Role, ist_date, iso_utc, now_utc
from common.responses import ApiError, api, created, ok, parse_body, path_param, route
from common.validators import require_fields, validate_date
from handlers.adherence import compute_adherence, fetch_window


@api
def handler(event, context):
    method, _ = route(event)

    if method == "POST":
        doc = require_role(event, Role.PHYSICIAN)
        body = parse_body(event)
        require_fields(body, ["notes"])
        patient_id = path_param(event, "patientId")
        assert_patient_access(doc["userId"], patient_id, relations=(Relation.PHYSICIAN,))
        snapshot = compute_adherence(fetch_window(patient_id, 30))["overall"]["adherencePct"]
        fid = uuid.uuid4().hex[:8]
        today = ist_date(now_utc())
        item = {"patientId": patient_id, "sk": f"{body.get('followUpDate') and validate_date(body['followUpDate'], 'followUpDate') or today}#{fid}",
                "followUpId": fid, "physicianId": doc["userId"], "adherencePct": snapshot,
                "notes": body["notes"], "status": "COMPLETED", "createdAt": iso_utc(now_utc()),
                "nextFollowUpDate": validate_date(body["nextFollowUpDate"], "nextFollowUpDate") if body.get("nextFollowUpDate") else None}
        db.put_item("followups", item)
        audit.record(patient_id, doc["userId"], "FOLLOWUP_CREATED", {"followUpId": fid})
        return created(item)

    if method == "GET":
        user = current_user(event)
        patient_id = path_param(event, "patientId")
        assert_patient_access(user["userId"], patient_id)
        items = db.query("followups", db.Key("patientId").eq(patient_id), scan_forward=False)
        if user["userId"] != patient_id:
            audit.record(patient_id, user["userId"], "FOLLOWUPS_VIEWED")
        return ok({"followUps": items})

    raise ApiError(404, "NOT_FOUND")
