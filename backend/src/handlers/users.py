"""GET/PUT /me (profile, language, consent) and GET /users/lookup?email= (invite helper)."""
from common import db
from common.auth import current_user, require_role
from common.constants import iso_utc, now_utc
from common.responses import ApiError, api, ok, parse_body, query_param, route
from common.validators import validate_language


def ensure_user(user: dict) -> dict:
    """Lazy-create the profile if the PostConfirmation trigger did not run."""
    item = db.get_item("users", {"userId": user["userId"]})
    if item:
        return item
    c = user["claims"]
    item = {"userId": user["userId"], "name": c.get("name") or (user.get("email") or "").split("@")[0],
            "role": user["role"] or "PATIENT", "email": user.get("email"), "language": "en",
            "createdAt": iso_utc(now_utc())}
    db.put_item("users", item, condition="attribute_not_exists(userId)")
    return item


@api
def handler(event, context):
    method, resource = route(event)
    if resource == "/users/lookup":
        require_role(event, "PATIENT", "PHYSICIAN")
        email = (query_param(event, "email") or "").strip().lower()
        if not email:
            raise ApiError(400, "VALIDATION_ERROR", "email is required")
        rows = db.query("users", db.Key("email").eq(email), index="email-index", limit=1)
        if not rows:
            raise ApiError(404, "USER_NOT_FOUND", "No account with that email. Ask them to sign up first.")
        return ok({"userId": rows[0]["userId"], "name": rows[0].get("name"), "role": rows[0].get("role")})  # nothing else is exposed

    user = current_user(event)
    profile = ensure_user(user)
    if method == "GET":
        return ok(profile)

    body = parse_body(event)
    sets, values, names = [], {}, {}
    if "name" in body:
        if not str(body["name"]).strip():
            raise ApiError(400, "VALIDATION_ERROR", "name cannot be empty")
        sets.append("#n = :name"); names["#n"] = "name"; values[":name"] = str(body["name"]).strip()
    if "phone" in body:
        sets.append("phone = :phone"); values[":phone"] = body["phone"]
    if "language" in body:
        sets.append("#l = :lang"); names["#l"] = "language"; values[":lang"] = validate_language(body["language"])
    if body.get("consent") is True:
        sets.append("consentAt = :c"); values[":c"] = iso_utc(now_utc())
    if not sets:
        raise ApiError(400, "VALIDATION_ERROR", "Nothing to update (name, phone, language, consent)")
    updated = db.update_item("users", {"userId": user["userId"]}, "SET " + ", ".join(sets),
                             values=values, names=names or None)
    return ok(updated)
