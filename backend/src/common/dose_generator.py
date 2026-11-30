"""Core logic: expands a prescription's medication schedules into individual dose events.

* Schedules are in IST; every stored timestamp is a UTC ISO string.
* Day numbering: startDate is day 1. A schedule entry {fromDay,toDay,times,qty} applies to
  days fromDay..toDay (toDay omitted = open-ended). This handles FIXED, VARIABLE (different
  qty/times per period), TAPERING (decreasing qty) and multi-drug prescriptions. PRN meds
  produce no scheduled doses.
* Generation is idempotent: dose ids are deterministic (uuid5) and writes are conditional,
  so the sweeper can safely re-run the same window every day.
"""
import uuid
from datetime import datetime, timedelta

from .constants import (GENERATION_DAYS, IST, DoseStatus, ScheduleType, ist_date, ist_local_to_utc_iso,
                        iso_utc, now_utc, parse_iso)
from datetime import date as _date

_NS = uuid.UUID("6f1c2a4e-1d3b-4c55-9d0e-0a1b2c3d4e5f")


def dose_id_for(prescription_id: str, med_id: str, scheduled_at: str) -> str:
    return uuid.uuid5(_NS, f"{prescription_id}|{med_id}|{scheduled_at}").hex[:16]


def _entry_for_day(schedule, day_no):
    for e in schedule or []:
        to = e.get("toDay")
        if int(e["fromDay"]) <= day_no and (to is None or day_no <= int(to)):
            return e
    return None


def expand_prescription(prescription: dict, from_date, days: int = GENERATION_DAYS,
                        now: datetime = None, skip_past: bool = True) -> list:
    """Pure function: returns dose-event items (not yet written).

    from_date: datetime.date (IST calendar day) to start from.
    skip_past: drop doses whose scheduled time is already before `now`
               (so a prescription created at 3pm doesn't start with a 'missed' 8am dose).
    """
    now = now or now_utc()
    start = _date.fromisoformat(prescription["startDate"])
    end = _date.fromisoformat(prescription["endDate"]) if prescription.get("endDate") else None
    pid, patient = prescription["prescriptionId"], prescription["patientId"]
    items = []
    for offset in range(days):
        day = from_date + timedelta(days=offset)
        if day < start or (end and day > end):
            continue
        day_no = (day - start).days + 1
        for med in prescription.get("medications", []):
            if med.get("scheduleType") == ScheduleType.PRN:
                continue
            entry = _entry_for_day(med.get("schedule"), day_no)
            if not entry:
                continue
            for hhmm in entry["times"]:
                sched = ist_local_to_utc_iso(day, hhmm)
                if skip_past and parse_iso(sched) < now:
                    continue
                did = dose_id_for(pid, med["medId"], sched)
                items.append({
                    "patientId": patient, "sk": f"{sched}#{did}", "doseId": did,
                    "scheduledAt": sched, "prescriptionId": pid, "medId": med["medId"],
                    "medName": med["name"], "qty": entry["qty"],
                    "strength": med.get("strength"), "form": med.get("form"), "instructions": med.get("instructions"), "status": DoseStatus.SCHEDULED,
                    "reminderSent": False, "alertSent": False,
                    "pendingKey": f"PENDING#{ist_date(parse_iso(sched))}",
                })
    items.sort(key=lambda d: d["sk"])
    return items


def write_doses(items: list) -> int:
    """Conditional puts so existing doses (and their status) are never overwritten."""
    from . import db
    created = 0
    for it in items:
        try:
            db.put_item("dose-events", it, condition="attribute_not_exists(sk)")
            created += 1
        except db.ConditionFailed:
            pass
    return created


def generate_window(prescription: dict, from_date=None, days: int = GENERATION_DAYS) -> int:
    now = now_utc()
    from_date = from_date or now.astimezone(IST).date()
    return write_doses(expand_prescription(prescription, from_date, days, now))


def delete_future_doses(patient_id: str, prescription_id: str) -> int:
    """Used when a prescription is edited/cancelled: removes not-yet-due SCHEDULED doses."""
    from . import db
    rows = db.query("dose-events", db.Key("prescriptionId").eq(prescription_id) & db.Key("scheduledAt").gt(iso_utc(now_utc())),
                    index="prescription-index", filter_expression=db.Attr("status").eq(DoseStatus.SCHEDULED))
    for r in rows:
        db.delete_item("dose-events", {"patientId": patient_id, "sk": r["sk"]})
    return len(rows)
