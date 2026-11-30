"""Audit trail: who accessed or changed which patient's data (supports DPDP consent story)."""
import logging
import uuid

from . import db
from .constants import iso_utc, now_utc

log = logging.getLogger(__name__)


def record(patient_id: str, actor_id: str, action: str, details=None):
    """Best-effort: auditing must never break the request."""
    try:
        ts = iso_utc(now_utc())
        item = {"patientId": patient_id, "sk": f"{ts}#{uuid.uuid4().hex[:8]}",
                "actorId": actor_id, "action": action, "details": details}
        db.put_item("audit-log", item)
    except Exception:  # noqa: BLE001
        log.exception("audit write failed")
