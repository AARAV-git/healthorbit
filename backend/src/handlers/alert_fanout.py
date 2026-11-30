"""Invoked by the sweeper or doses.py on a missed dose.

Looks up every ACTIVE care link for the patient and notifies each person. A conditional
write on `alertSent` guarantees nobody is alerted twice, even if invoked concurrently.
Event: {"patientId": "...", "doseSk": "<scheduledAt>#<doseId>"}
"""
import logging

from common import db, notify
from common.constants import IST, REASON_LABELS, LinkStatus, NotificationType, parse_iso

log = logging.getLogger()


def handler(event, context):
    patient_id, dose_sk = event["patientId"], event["doseSk"]
    key = {"patientId": patient_id, "sk": dose_sk}
    try:   # claim the alert first
        dose = db.update_item("dose-events", key, "SET alertSent = :t",
                              {":t": True, ":f": False},
                              condition="attribute_exists(sk) AND (attribute_not_exists(alertSent) OR alertSent = :f)")
    except db.ConditionFailed:
        return {"notified": 0, "skipped": "already alerted or dose missing"}

    patient = db.get_item("users", {"userId": patient_id}) or {}
    when = parse_iso(dose["scheduledAt"]).astimezone(IST).strftime("%d %b, %I:%M %p")
    reason = dose.get("reasonCode")
    msg = f"{patient.get('name', 'A patient')} missed {dose['medName']} (scheduled {when} IST)."
    if reason:
        msg += f" Reason: {REASON_LABELS.get(reason, reason)}."
    else:
        msg += " No response yet."

    links = db.query("care-links", db.Key("patientId").eq(patient_id))
    sent = 0
    for link in links:
        if link.get("status") != LinkStatus.ACTIVE or link.get("notifyOnMissed") is False:
            continue
        try:
            notify.notify_user(link["linkedUserId"], NotificationType.MISSED_DOSE, msg, patient_id=patient_id,
                               dose_id=dose["doseId"], subject="HealthOrbit: missed dose alert")
            sent += 1
        except Exception:  # noqa: BLE001  one failure must not block the others
            log.exception("alert failed for %s", link["linkedUserId"])
    return {"notified": sent}
