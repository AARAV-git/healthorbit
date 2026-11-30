"""POST /links, PUT /links/{id}, GET /links  - the consent/privacy backbone.

PUT /links/{patientId}/{linkedUserId}; GET /links?as=patient|linked.
"""
from common import audit, db, notify
from common.auth import current_user, require_role
from common.constants import (RELATION_ROLE, RELATIONS, LinkStatus, NotificationType, Role, iso_utc, now_utc)
from common.responses import ApiError, api, created, ok, parse_body, path_param, query_param, route


def _name(uid):
    u = db.get_item("users", {"userId": uid}) or {}
    return u.get("name") or u.get("email") or uid


def _view(link, other_id):
    return {**link, "id": f"{link['patientId']}:{link['linkedUserId']}", "name": _name(other_id)}


@api
def handler(event, context):
    method, resource = route(event)
    user = current_user(event)

    if (method, resource) == ("POST", "/links"):
        require_role(event, Role.PATIENT)
        body = parse_body(event)
        relation = body.get("relation")
        if relation not in RELATIONS:
            raise ApiError(400, "VALIDATION_ERROR", f"relation must be one of: {', '.join(RELATIONS)}")
        if body.get("linkedUserId"):
            target = db.get_item("users", {"userId": body["linkedUserId"]})
        elif body.get("email"):
            rows = db.query("users", db.Key("email").eq(body["email"]), index="email-index", limit=1)
            target = rows[0] if rows else None
        else:
            raise ApiError(400, "VALIDATION_ERROR", "Provide linkedUserId or email")
        if not target:
            raise ApiError(404, "USER_NOT_FOUND", "That person has not signed up yet")
        if target["userId"] == user["userId"]:
            raise ApiError(400, "VALIDATION_ERROR", "You cannot link to yourself")
        if target.get("role") != RELATION_ROLE[relation]:
            raise ApiError(400, "ROLE_MISMATCH", f"{relation} links need a {RELATION_ROLE[relation]} account")
        key = {"patientId": user["userId"], "linkedUserId": target["userId"]}
        existing = db.get_item("care-links", key)
        if existing and existing.get("status") in (LinkStatus.ACTIVE, LinkStatus.PENDING):
            raise ApiError(409, "LINK_EXISTS", f"A {existing['status']} link already exists")
        link = {**key, "relation": relation, "status": LinkStatus.PENDING,
                "notifyOnMissed": body.get("notifyOnMissed", True) is not False}
        db.put_item("care-links", link)
        patient = db.get_item("users", {"userId": user["userId"]}) or {}
        notify.notify_user(target["userId"], NotificationType.LINK_INVITE,
                           f"{patient.get('name', 'A patient')} invited you as {relation.lower()} on HealthOrbit.",
                           patient_id=user["userId"], subject="HealthOrbit care invitation", user=target)
        audit.record(user["userId"], user["userId"], "LINK_INVITED", {"linkedUserId": target["userId"], "relation": relation})
        return created(_view(link, target["userId"]))

    if (method, resource) == ("PUT", "/links/{patientId}/{linkedUserId}"):
        patient_id, linked_id = path_param(event, "patientId"), path_param(event, "linkedUserId")
        is_patient, is_linked = user["userId"] == patient_id, user["userId"] == linked_id
        if not (is_patient or is_linked):
            raise ApiError(403, "FORBIDDEN", "Not your link")
        body = parse_body(event)
        key = {"patientId": patient_id, "linkedUserId": linked_id}
        if not db.get_item("care-links", key):
            raise ApiError(404, "LINK_NOT_FOUND")
        action = body.get("action")
        try:
            if action in ("ACCEPT", "DECLINE"):
                if not is_linked:
                    raise ApiError(403, "FORBIDDEN", "Only the invitee can accept or decline")
                new = LinkStatus.ACTIVE if action == "ACCEPT" else LinkStatus.REVOKED
                sets = "SET #s = :new" + (", grantedAt = :now" if action == "ACCEPT" else "")
                values = {":new": new, ":p": LinkStatus.PENDING, ":now": iso_utc(now_utc())}
                if action != "ACCEPT":
                    values.pop(":now")
                link = db.update_item("care-links", key, sets, values, {"#s": "status"}, condition="#s = :p")
            elif action == "REVOKE":
                link = db.update_item("care-links", key, "SET #s = :r",
                                      {":r": LinkStatus.REVOKED, ":rev": LinkStatus.REVOKED},
                                      {"#s": "status"}, condition="#s <> :rev")
            elif "notifyOnMissed" in body:
                if not is_patient:
                    raise ApiError(403, "FORBIDDEN", "Only the patient can change alert settings")
                link = db.update_item("care-links", key, "SET notifyOnMissed = :n",
                                      {":n": bool(body["notifyOnMissed"])})
            else:
                raise ApiError(400, "VALIDATION_ERROR", "action must be ACCEPT, DECLINE or REVOKE (or send notifyOnMissed)")
        except db.ConditionFailed:
            raise ApiError(409, "INVALID_STATE", "Link is not in a state that allows this action")
        audit.record(patient_id, user["userId"], f"LINK_{action or 'UPDATED'}", {"linkedUserId": linked_id})
        return ok(_view(link, linked_id if is_patient else patient_id))

    if (method, resource) == ("GET", "/links"):
        if query_param(event, "as", "patient") == "linked":
            rows = db.query("care-links", db.Key("linkedUserId").eq(user["userId"]), index="linkedUser-index")
            return ok({"links": [_view(l, l["patientId"]) for l in rows if l.get("status") != LinkStatus.REVOKED]})
        rows = db.query("care-links", db.Key("patientId").eq(user["userId"]))
        return ok({"links": [_view(l, l["linkedUserId"]) for l in rows]})

    raise ApiError(404, "NOT_FOUND")
