"""EventBridge, every 5 minutes.

1. Doses due now           -> send reminder (once, claimed via reminderSent).
2. Doses past grace window -> mark MISSED, clear pendingKey, trigger alert_fanout.
3. Once a day (00:xx IST)  -> extend the dose window to 7 days ahead for ACTIVE prescriptions.

Reads only the sparse `due-index` (pendingKey = PENDING#<IST date>), never scans dose-events.
"""
import logging
from datetime import timedelta

from common import db, dose_generator, notify
from common.constants import (GRACE_MINUTES, IST, SWEEP_LOOKBACK_DAYS, DoseStatus, NotificationType, ist_date,
                              iso_utc, now_utc, parse_iso)

log = logging.getLogger()


def _remind(d):
    try:   # claim first so overlapping runs never double-send
        db.update_item("dose-events", {"patientId": d["patientId"], "sk": d["sk"]}, "SET reminderSent = :t",
                       {":t": True, ":f": False, ":sch": DoseStatus.SCHEDULED},
                       names={"#s": "status"}, condition="reminderSent = :f AND #s = :sch")
    except db.ConditionFailed:
        return False
    when = parse_iso(d["scheduledAt"]).astimezone(IST).strftime("%I:%M %p")
    notify.notify_user(d["patientId"], NotificationType.DOSE_REMINDER,
                       f"Time to take {d['medName']} (qty {d.get('qty', 1)}) - due {when}.",
                       patient_id=d["patientId"], dose_id=d["doseId"], subject="HealthOrbit: dose reminder")
    return True


def _mark_missed(d, now_iso):
    try:
        db.update_item("dose-events", {"patientId": d["patientId"], "sk": d["sk"]},
                       "SET #s = :m, autoMissed = :t, respondedAt = :now REMOVE pendingKey",
                       {":m": DoseStatus.MISSED, ":t": True, ":now": now_iso, ":sch": DoseStatus.SCHEDULED},
                       names={"#s": "status"}, condition="#s = :sch")
    except db.ConditionFailed:
        return False        # patient responded in the meantime
    notify.invoke_fanout(d["patientId"], d["sk"])
    return True


def _extend_windows():
    rows = db.scan("prescriptions", db.Attr("status").eq("ACTIVE"))
    today = now_utc().astimezone(IST).date()
    created = 0
    for p in rows:
        if p.get("endDate") and p["endDate"] < today.isoformat():
            db.update_item("prescriptions", {"patientId": p["patientId"], "prescriptionId": p["prescriptionId"]},
                           "SET #s = :c", {":c": "COMPLETED"}, {"#s": "status"})
            continue
        created += dose_generator.generate_window(p, from_date=today)
    return created


def handler(event, context):
    now = now_utc()
    now_iso = iso_utc(now)
    stats = {"reminders": 0, "missed": 0, "extended": 0}
    for back in range(SWEEP_LOOKBACK_DAYS + 1):
        pk = f"PENDING#{ist_date(now - timedelta(days=back))}"
        due = db.query("dose-events", db.Key("pendingKey").eq(pk) & db.Key("scheduledAt").lte(now_iso), index="due-index")
        for d in due:
            if d.get("status") != DoseStatus.SCHEDULED:
                continue
            try:
                if now - parse_iso(d["scheduledAt"]) >= timedelta(minutes=GRACE_MINUTES):
                    stats["missed"] += _mark_missed(d, now_iso)
                elif not d.get("reminderSent"):
                    stats["reminders"] += _remind(d)
            except Exception:  # noqa: BLE001 - keep sweeping
                log.exception("sweep failed for %s", d.get("sk"))
    if now.astimezone(IST).hour == 0:           # 12 idempotent runs/day; first one does the work
        try:
            stats["extended"] = _extend_windows()
        except Exception:  # noqa: BLE001
            log.exception("window extension failed")
    log.info("sweep %s", stats)
    return stats
