"""GET /notifications, PUT /notifications/{id}/read - in-app feed. id = sort key with '#'->'~'."""
from common import db
from common.auth import current_user
from common.responses import ApiError, api, ok, path_param, query_param, route


@api
def handler(event, context):
    user = current_user(event)
    method, _ = route(event)

    if method == "GET":
        try:
            limit = max(1, min(int(query_param(event, "limit", 50)), 100))
        except ValueError:
            raise ApiError(400, "VALIDATION_ERROR", "limit must be an integer")
        flt = db.Attr("read").eq(False) if query_param(event, "unread") == "true" else None
        rows = db.query("notifications", db.Key("userId").eq(user["userId"]), filter_expression=flt,
                        limit=limit, scan_forward=False)
        for r in rows:
            r["id"] = r["sk"].replace("#", "~")
        return ok({"notifications": rows})

    if method == "PUT":
        sk = path_param(event, "id").replace("~", "#")
        try:
            db.update_item("notifications", {"userId": user["userId"], "sk": sk}, "SET #r = :t",
                           {":t": True}, {"#r": "read"}, condition="attribute_exists(sk)")
        except db.ConditionFailed:
            raise ApiError(404, "NOTIFICATION_NOT_FOUND")
        return ok({"id": sk.replace("#", "~"), "read": True})

    raise ApiError(404, "NOT_FOUND")
