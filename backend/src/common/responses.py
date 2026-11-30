"""Standard JSON responses, error codes, CORS and the @api handler wrapper."""
import functools
import json
import logging
import os
from decimal import Decimal

logger = logging.getLogger()
logger.setLevel(logging.INFO)


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str = ""):
        super().__init__(message or code)
        self.status, self.code, self.message = status, code, message or code


def _default(o):
    if isinstance(o, Decimal):
        return int(o) if o == o.to_integral_value() else float(o)
    if isinstance(o, set):
        return sorted(o)
    raise TypeError(f"Not serialisable: {type(o)}")


def _headers():
    return {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": os.environ.get("ALLOWED_ORIGIN", "*"),
        "Access-Control-Allow-Headers": "Content-Type,Authorization",
        "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    }


def response(status: int, body=None):
    return {"statusCode": status, "headers": _headers(), "body": json.dumps(body if body is not None else {}, default=_default)}


def ok(body=None):
    return response(200, body)


def created(body=None):
    return response(201, body)


def error(status: int, code: str, message: str = ""):
    return response(status, {"error": code, "message": message or code})


def parse_body(event) -> dict:
    raw = event.get("body")
    if not raw:
        return {}
    try:
        data = json.loads(raw)
    except (ValueError, TypeError):
        raise ApiError(400, "INVALID_JSON", "Request body must be valid JSON")
    if not isinstance(data, dict):
        raise ApiError(400, "INVALID_JSON", "Request body must be a JSON object")
    return data


def path_param(event, name: str) -> str:
    from urllib.parse import unquote
    val = (event.get("pathParameters") or {}).get(name)
    if not val:
        raise ApiError(400, "MISSING_PATH_PARAM", f"Missing path parameter '{name}'")
    return unquote(val)


def query_param(event, name: str, default=None):
    return (event.get("queryStringParameters") or {}).get(name, default)


def route(event):
    return (event.get("httpMethod", "").upper(), event.get("resource", ""))


def api(fn):
    """Wraps a Lambda handler: CORS preflight, ApiError -> JSON, unexpected -> 500."""
    @functools.wraps(fn)
    def wrapper(event, context=None):
        if (event.get("httpMethod") or "").upper() == "OPTIONS":
            return response(200, {})
        try:
            return fn(event, context)
        except ApiError as e:
            return error(e.status, e.code, e.message)
        except Exception:  # noqa: BLE001
            logger.exception("Unhandled error")
            return error(500, "INTERNAL_ERROR", "Something went wrong")
    return wrapper
