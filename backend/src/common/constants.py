"""Constants, enums and IST/UTC time helpers shared by every Lambda.

Rule of the system: schedules are written in IST, stored as UTC ISO strings
("YYYY-MM-DDTHH:MM:SSZ"), and compared in UTC. India has no DST so a fixed
+05:30 offset is used (no tzdata dependency on Lambda).
"""
import os
from datetime import date, datetime, timedelta, timezone

TABLE_PREFIX = os.environ.get("TABLE_PREFIX", "healthorbit")

IST = timezone(timedelta(hours=5, minutes=30))
UTC = timezone.utc
ISO_FMT = "%Y-%m-%dT%H:%M:%SZ"


class Role:
    PATIENT = "PATIENT"
    CAREGIVER = "CAREGIVER"
    PHYSICIAN = "PHYSICIAN"
    PHARMACIST = "PHARMACIST"
    HOSPITAL_ADMIN = "HOSPITAL_ADMIN"


ALL_ROLES = (Role.PATIENT, Role.CAREGIVER, Role.PHYSICIAN, Role.PHARMACIST, Role.HOSPITAL_ADMIN)
# Physicians, pharmacists and hospital admins are created by an admin / the seed script
# (production would verify medical registration numbers).
SELF_SIGNUP_ROLES = (Role.PATIENT, Role.CAREGIVER)


class DoseStatus:
    SCHEDULED = "SCHEDULED"
    TAKEN = "TAKEN"
    MISSED = "MISSED"


class ReasonCode:
    FORGOT = "FORGOT"
    SIDE_EFFECTS = "SIDE_EFFECTS"
    RAN_OUT = "RAN_OUT"
    COST = "COST"
    FELT_BETTER = "FELT_BETTER"
    UNWELL = "UNWELL"
    OTHER = "OTHER"


REASON_CODES = (
    ReasonCode.FORGOT, ReasonCode.SIDE_EFFECTS, ReasonCode.RAN_OUT, ReasonCode.COST,
    ReasonCode.FELT_BETTER, ReasonCode.UNWELL, ReasonCode.OTHER,
)
REASON_LABELS = {
    "FORGOT": "Forgot",
    "SIDE_EFFECTS": "Side effects",
    "RAN_OUT": "Ran out of medicine",
    "COST": "Cost",
    "FELT_BETTER": "Felt better",
    "UNWELL": "Felt unwell",
    "OTHER": "Other",
    "NO_REASON": "No reason given",
}

GRACE_MINUTES = 30          # minutes after scheduled time before a dose is MISSED
GENERATION_DAYS = 7         # dose events generated per window
SWEEP_LOOKBACK_DAYS = 2     # sweeper checks pending partitions for today and N days back
NOTIFICATION_TTL_DAYS = 30
REFILL_WARNING_DAYS = 3


class Relation:
    FAMILY = "FAMILY"
    CAREGIVER = "CAREGIVER"
    PHYSICIAN = "PHYSICIAN"
    PHARMACIST = "PHARMACIST"


RELATIONS = (Relation.FAMILY, Relation.CAREGIVER, Relation.PHYSICIAN, Relation.PHARMACIST)
# Which Cognito role a linked user must have for each relation type.
RELATION_ROLE = {
    Relation.FAMILY: Role.CAREGIVER,
    Relation.CAREGIVER: Role.CAREGIVER,
    Relation.PHYSICIAN: Role.PHYSICIAN,
    Relation.PHARMACIST: Role.PHARMACIST,
}


class LinkStatus:
    PENDING = "PENDING"
    ACTIVE = "ACTIVE"
    REVOKED = "REVOKED"


class NotificationType:
    DOSE_REMINDER = "DOSE_REMINDER"
    MISSED_DOSE = "MISSED_DOSE"
    LINK_INVITE = "LINK_INVITE"
    FOLLOWUP_DUE = "FOLLOWUP_DUE"


class ScheduleType:
    FIXED = "FIXED"
    VARIABLE = "VARIABLE"
    TAPERING = "TAPERING"
    PRN = "PRN"


SCHEDULE_TYPES = (ScheduleType.FIXED, ScheduleType.VARIABLE, ScheduleType.TAPERING, ScheduleType.PRN)
CONDITION_TYPES = ("ACUTE", "CHRONIC")
PRESCRIPTION_STATUSES = ("ACTIVE", "COMPLETED", "CANCELLED")
ORG_TYPES = ("HOSPITAL", "PHARMACY")
LANGUAGES = ("en", "hi", "mr", "gu", "ta", "te", "kn", "ml", "bn", "pa")


# ---------------------------------------------------------------- time helpers
def now_utc() -> datetime:
    return datetime.now(UTC)


def iso_utc(dt: datetime) -> str:
    return dt.astimezone(UTC).strftime(ISO_FMT)


def parse_iso(s: str) -> datetime:
    return datetime.strptime(s, ISO_FMT).replace(tzinfo=UTC)


def ist_date(dt: datetime) -> str:
    """IST calendar date (YYYY-MM-DD) of an aware datetime."""
    return dt.astimezone(IST).date().isoformat()


def ist_local_to_utc_iso(day: date, hhmm: str) -> str:
    """A wall-clock IST time on `day` -> UTC ISO string."""
    h, m = hhmm.split(":")
    local = datetime(day.year, day.month, day.day, int(h), int(m), tzinfo=IST)
    return iso_utc(local)


def ist_day_bounds_utc(day_str: str):
    """(start, end) UTC ISO strings covering the whole IST day `day_str`."""
    d = date.fromisoformat(day_str)
    start = datetime(d.year, d.month, d.day, tzinfo=IST)
    end = start + timedelta(days=1) - timedelta(seconds=1)
    return iso_utc(start), iso_utc(end)
