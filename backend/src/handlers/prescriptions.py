"""POST/GET /patients/{patientId}/prescriptions, PUT /patients/{patientId}/prescriptions/{prescriptionId}.

Doctor creates a prescription (needs an ACTIVE PHYSICIAN link), dose events for the next 7 days are generated.
"""
import uuid

from common import audit, db, dose_generator
from common.auth import assert_patient_access, current_user, require_role
from common.constants import Relation, Role, iso_utc, now_utc
from common.responses import ApiError, api, created, ok, parse_body, path_param, route
from common.validators import validate_prescription


@api
def handler(event, context):
    method, resource = route(event)
    patient_id = path_param(event, "patientId")

    if (method, resource) == ("POST", "/patients/{patientId}/prescriptions"):
        doc = require_role(event, Role.PHYSICIAN)
        assert_patient_access(doc["userId"], patient_id, relations=(Relation.PHYSICIAN,))
        clean = validate_prescription(parse_body(event))
        presc = {"patientId": patient_id, "prescriptionId": f"rx_{uuid.uuid4().hex[:10]}", "physicianId": doc["userId"],
                 "status": "ACTIVE", "createdAt": iso_utc(now_utc()), **clean}
        db.put_item("prescriptions", presc)
        n = dose_generator.generate_window(presc)
        audit.record(patient_id, doc["userId"], "PRESCRIPTION_CREATED", {"prescriptionId": presc["prescriptionId"]})
        return created({**presc, "dosesGenerated": n})

    if (method, resource) == ("GET", "/patients/{patientId}/prescriptions"):
        user = current_user(event)
        assert_patient_access(user["userId"], patient_id)
        items = db.query("prescriptions", db.Key("patientId").eq(patient_id))
        if user["userId"] != patient_id:
            audit.record(patient_id, user["userId"], "PRESCRIPTIONS_VIEWED")
        return ok({"prescriptions": sorted(items, key=lambda p: p.get("createdAt", ""), reverse=True)})

    if (method, resource) == ("PUT", "/patients/{patientId}/prescriptions/{prescriptionId}"):
        doc = require_role(event, Role.PHYSICIAN)
        presc = db.get_item("prescriptions", {"patientId": patient_id, "prescriptionId": path_param(event, "prescriptionId")})
        if not presc:
            raise ApiError(404, "PRESCRIPTION_NOT_FOUND")
        if presc["physicianId"] != doc["userId"]:
            raise ApiError(403, "FORBIDDEN", "Only the prescribing physician can edit this prescription")
        assert_patient_access(doc["userId"], patient_id, relations=(Relation.PHYSICIAN,))
        changes = validate_prescription(parse_body(event), partial=True)
        if not changes:
            raise ApiError(400, "VALIDATION_ERROR", "Nothing to update")
        merged = {**presc, **changes}
        if merged.get("endDate") and merged["endDate"] < merged["startDate"]:
            raise ApiError(400, "VALIDATION_ERROR", "endDate cannot be before startDate")
        changes["updatedAt"] = iso_utc(now_utc())
        names = {f"#{i}": k for i, k in enumerate(changes)}
        values = {f":{i}": v for i, v in enumerate(changes.values())}
        updated = db.update_item("prescriptions", {"patientId": patient_id, "prescriptionId": presc["prescriptionId"]},
                                 "SET " + ", ".join(f"#{i} = :{i}" for i in range(len(changes))), values, names)
        regenerated = 0
        if set(changes) & {"medications", "startDate", "endDate", "status"}:   # rebuild not-yet-due doses
            dose_generator.delete_future_doses(patient_id, presc["prescriptionId"])
            if updated["status"] == "ACTIVE":
                regenerated = dose_generator.generate_window(updated)
        audit.record(patient_id, doc["userId"], "PRESCRIPTION_UPDATED", {"fields": list(changes)})
        return ok({**updated, "dosesGenerated": regenerated})

    raise ApiError(404, "NOT_FOUND")
