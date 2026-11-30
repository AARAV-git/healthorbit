"""GET/POST /orgs and POST /orgs/{orgId}/members - hospitals, pharmacies and their staff."""
import uuid

from common import db
from common.auth import current_user, require_role
from common.constants import ORG_TYPES, Role
from common.responses import ApiError, api, created, ok, parse_body, path_param, query_param, route
from common.validators import require_fields, validate_org_type


@api
def handler(event, context):
    method, resource = route(event)
    if (method, resource) == ("GET", "/orgs"):
        current_user(event)
        flt = None
        if query_param(event, "type"):
            flt = db.Attr("type").eq(validate_org_type(query_param(event, "type")))
        if query_param(event, "city"):
            c = db.Attr("city").eq(query_param(event, "city"))
            flt = c if flt is None else flt & c
        return ok({"organizations": db.scan("organizations", flt)})

    if (method, resource) == ("POST", "/orgs"):
        admin = require_role(event, Role.HOSPITAL_ADMIN)
        body = parse_body(event)
        require_fields(body, ["type", "name"])
        org = {"orgId": f"org_{uuid.uuid4().hex[:10]}", "type": validate_org_type(body["type"]),
               "name": body["name"], "city": body.get("city")}
        db.put_item("organizations", org)
        profile = db.get_item("users", {"userId": admin["userId"]}) or {}
        if not profile.get("orgId"):           # admin belongs to the first org they create
            db.update_item("users", {"userId": admin["userId"]}, "SET orgId = :o", {":o": org["orgId"]})
        return created(org)

    if (method, resource) == ("POST", "/orgs/{orgId}/members"):
        admin = require_role(event, Role.HOSPITAL_ADMIN)
        org_id = path_param(event, "orgId")
        profile = db.get_item("users", {"userId": admin["userId"]}) or {}
        if profile.get("orgId") != org_id:
            raise ApiError(403, "NOT_ORG_ADMIN", "You can only manage your own organization")
        org = db.get_item("organizations", {"orgId": org_id})
        if not org:
            raise ApiError(404, "ORG_NOT_FOUND")
        body = parse_body(event)
        require_fields(body, ["email"])
        rows = db.query("users", db.Key("email").eq(body["email"]), index="email-index", limit=1)
        if not rows:
            raise ApiError(404, "USER_NOT_FOUND", "No user with that email")
        target = rows[0]
        expected = {"HOSPITAL": Role.PHYSICIAN, "PHARMACY": Role.PHARMACIST}[org["type"]]
        if target["role"] != expected:
            raise ApiError(400, "ROLE_MISMATCH", f"A {org['type']} can only have {expected} members")
        updated = db.update_item("users", {"userId": target["userId"]}, "SET orgId = :o", {":o": org_id})
        return ok({"userId": updated["userId"], "orgId": org_id})

    raise ApiError(404, "NOT_FOUND")
