"""Notifications: writes the in-app record and pushes through a swappable channel.

Add SMS/WhatsApp by registering another function in CHANNELS.
"""
import json
import logging
import os
import uuid
from datetime import timedelta

from . import db
from .constants import NOTIFICATION_TTL_DAYS, iso_utc, now_utc

log = logging.getLogger(__name__)


def _send_email(user: dict, subject: str, message: str) -> str:
    sender = os.environ.get("SES_SENDER")
    if not sender or not user.get("email"):
        return "SKIPPED"
    try:
        import boto3
        boto3.client("ses").send_email(
            Source=sender,
            Destination={"ToAddresses": [user["email"]]},
            Message={"Subject": {"Data": subject}, "Body": {"Text": {"Data": message}}},
        )
        return "SENT"
    except Exception:  # noqa: BLE001
        log.exception("SES send failed")
        return "FAILED"


CHANNELS = {"email": _send_email}   # e.g. add "sms": _send_sms later


def notify_user(user_id, ntype, message, patient_id=None, dose_id=None, subject="HealthOrbit", user=None):
    """Create the in-app notification and attempt delivery. Returns the stored record."""
    user = user or db.get_item("users", {"userId": user_id}) or {}
    status = "SKIPPED"
    for send in CHANNELS.values():
        status = send(user, subject, message)
    now = now_utc()
    created_at = iso_utc(now)
    nid = uuid.uuid4().hex[:10]
    item = {
        "userId": user_id, "sk": f"{created_at}#{nid}", "type": ntype, "patientId": patient_id,
        "doseId": dose_id, "message": message, "read": False, "deliveryStatus": status,
        "createdAt": created_at, "ttl": int((now + timedelta(days=NOTIFICATION_TTL_DAYS)).timestamp()),
    }
    db.put_item("notifications", item)
    return item


def invoke_fanout(patient_id: str, dose_sk: str):
    """Trigger alert_fanout asynchronously (or inline when running locally/tests)."""
    payload = {"patientId": patient_id, "doseSk": dose_sk}
    fn = os.environ.get("ALERT_FANOUT_FUNCTION")
    if fn:
        import boto3
        boto3.client("lambda").invoke(FunctionName=fn, InvocationType="Event", Payload=json.dumps(payload).encode())
    else:
        from handlers import alert_fanout
        alert_fanout.handler(payload, None)
