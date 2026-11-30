"""Input validation. Raises ApiError(400) with a clear message."""
import re
import uuid
from datetime import date

from .constants import (CONDITION_TYPES, LANGUAGES, ORG_TYPES, PRESCRIPTION_STATUSES, REASON_CODES,
                        SCHEDULE_TYPES, ScheduleType)
from .responses import ApiError

_TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def bad(msg, code="VALIDATION_ERROR"):
    raise ApiError(400, code, msg)


def require_fields(body: dict, fields):
    missing = [f for f in fields if body.get(f) in (None, "", [])]
    if missing:
        bad(f"Missing required field(s): {', '.join(missing)}")


def validate_reason_code(code):
    if code not in REASON_CODES:
        bad(f"reasonCode must be one of: {', '.join(REASON_CODES)}", "INVALID_REASON_CODE")
    return code


def validate_date(value, field="date") -> str:
    try:
        date.fromisoformat(str(value))
    except ValueError:
        bad(f"{field} must be a valid YYYY-MM-DD date")
    return str(value)


def validate_time(value) -> str:
    if not isinstance(value, str) or not _TIME_RE.match(value):
        bad(f"Invalid time '{value}', expected HH:MM (24h, IST)")
    return value


def validate_language(value):
    if value not in LANGUAGES:
        bad(f"language must be one of: {', '.join(LANGUAGES)}")
    return value


def validate_org_type(value):
    if value not in ORG_TYPES:
        bad(f"type must be one of: {', '.join(ORG_TYPES)}")
    return value


def _num(v, field):
    if isinstance(v, bool) or not isinstance(v, (int, float)) or v <= 0:
        bad(f"{field} must be a positive number")
    return int(v) if float(v).is_integer() else v


def validate_schedule(schedule_type, schedule):
    """Normalises and validates a medication schedule list."""
    if schedule_type not in SCHEDULE_TYPES:
        bad(f"scheduleType must be one of: {', '.join(SCHEDULE_TYPES)}")
    if schedule_type == ScheduleType.PRN:
        return []
    if not isinstance(schedule, list) or not schedule:
        bad("schedule must be a non-empty list for non-PRN medications")
    if schedule_type == ScheduleType.FIXED and len(schedule) != 1:
        bad("FIXED schedule must have exactly one entry")

    out, last_to = [], 0
    for i, e in enumerate(sorted(schedule, key=lambda x: x.get("fromDay", 0) if isinstance(x, dict) else 0)):
        if not isinstance(e, dict):
            bad(f"schedule[{i}] must be an object")
        f, t = e.get("fromDay"), e.get("toDay")
        if not isinstance(f, int) or f < 1:
            bad(f"schedule[{i}].fromDay must be an integer >= 1")
        if t is not None and (not isinstance(t, int) or t < f):
            bad(f"schedule[{i}].toDay must be an integer >= fromDay (or omitted for open-ended)")
        if f <= last_to:
            bad("schedule day ranges must not overlap")
        if t is None and i != len(schedule) - 1:
            bad("only the last schedule entry can be open-ended")
        last_to = t if t is not None else 10 ** 9
        times = e.get("times")
        if not isinstance(times, list) or not times:
            bad(f"schedule[{i}].times must be a non-empty list of HH:MM")
        times = sorted({validate_time(x) for x in times})
        out.append({"fromDay": f, **({"toDay": t} if t is not None else {}),
                    "times": times, "qty": _num(e.get("qty"), f"schedule[{i}].qty")})
    return out


def validate_medications(meds):
    if not isinstance(meds, list) or not meds:
        bad("medications must be a non-empty list")
    out = []
    for i, m in enumerate(meds):
        if not isinstance(m, dict):
            bad(f"medications[{i}] must be an object")
        if not m.get("name"):
            bad(f"medications[{i}].name is required")
        stype = m.get("scheduleType")
        out.append({
            "medId": m.get("medId") or f"med_{uuid.uuid4().hex[:8]}",
            "name": str(m["name"]), "strength": m.get("strength"), "form": m.get("form"),
            "instructions": m.get("instructions"), "scheduleType": stype,
            "schedule": validate_schedule(stype, m.get("schedule")),
        })
    return out


def validate_prescription(body: dict, partial=False) -> dict:
    """Returns a cleaned dict of prescription fields."""
    if not partial:
        require_fields(body, ["condition", "conditionType", "startDate", "medications"])
    out = {}
    if "condition" in body:
        out["condition"] = str(body["condition"])
    if "conditionType" in body:
        if body["conditionType"] not in CONDITION_TYPES:
            bad(f"conditionType must be one of: {', '.join(CONDITION_TYPES)}")
        out["conditionType"] = body["conditionType"]
    if "startDate" in body:
        out["startDate"] = validate_date(body["startDate"], "startDate")
    if body.get("endDate"):
        out["endDate"] = validate_date(body["endDate"], "endDate")
    if "medications" in body:
        out["medications"] = validate_medications(body["medications"])
    if "status" in body:
        if body["status"] not in PRESCRIPTION_STATUSES:
            bad(f"status must be one of: {', '.join(PRESCRIPTION_STATUSES)}")
        out["status"] = body["status"]
    if out.get("startDate") and out.get("endDate") and out["endDate"] < out["startDate"]:
        bad("endDate cannot be before startDate")
    return out
