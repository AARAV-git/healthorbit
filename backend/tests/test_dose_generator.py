import os, sys
from datetime import date, datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from common.constants import UTC, parse_iso, ist_local_to_utc_iso          # noqa: E402
from common.dose_generator import dose_id_for, expand_prescription        # noqa: E402

NOW = datetime(2026, 11, 29, 0, 0, tzinfo=UTC)   # 05:30 IST on 29 Nov


def rx(meds, start="2026-11-29", end=None):
    p = {"patientId": "p1", "prescriptionId": "rx1", "startDate": start, "medications": meds}
    if end:
        p["endDate"] = end
    return p


def med(stype, schedule, medId="m1"):
    return {"medId": medId, "name": "Drug", "scheduleType": stype, "schedule": schedule}


def test_ist_to_utc_conversion():
    assert ist_local_to_utc_iso(date(2026, 11, 29), "08:00") == "2026-11-29T02:30:00Z"
    assert ist_local_to_utc_iso(date(2026, 11, 29), "00:15") == "2026-11-28T18:45:00Z"   # crosses UTC midnight


def test_fixed_twice_daily_seven_days():
    items = expand_prescription(rx([med("FIXED", [{"fromDay": 1, "times": ["08:00", "20:00"], "qty": 1}])]), date(2026, 11, 29), 7, NOW)
    assert len(items) == 14
    assert items[0]["scheduledAt"] == "2026-11-29T02:30:00Z" and items[1]["scheduledAt"] == "2026-11-29T14:30:00Z"
    assert all(i["status"] == "SCHEDULED" and i["pendingKey"].startswith("PENDING#") for i in items)


def test_pending_key_uses_ist_date():
    items = expand_prescription(rx([med("FIXED", [{"fromDay": 1, "times": ["00:15"], "qty": 1}])], start="2026-11-30"), date(2026, 11, 30), 1, NOW)
    assert items[0]["scheduledAt"] == "2026-11-29T18:45:00Z" and items[0]["pendingKey"] == "PENDING#2026-11-30"


def test_variable_and_tapering_quantities():
    sched = [{"fromDay": 1, "toDay": 2, "times": ["08:00"], "qty": 4}, {"fromDay": 3, "toDay": 4, "times": ["08:00"], "qty": 2},
             {"fromDay": 5, "times": ["08:00"], "qty": 1}]
    items = expand_prescription(rx([med("TAPERING", sched)]), date(2026, 11, 29), 7, NOW)
    assert [i["qty"] for i in items] == [4, 4, 2, 2, 1, 1, 1]


def test_end_date_and_start_date_bounds():
    m = med("FIXED", [{"fromDay": 1, "times": ["08:00"], "qty": 1}])
    assert len(expand_prescription(rx([m], end="2026-12-01"), date(2026, 11, 29), 7, NOW)) == 3
    assert expand_prescription(rx([m], start="2026-12-10"), date(2026, 11, 29), 7, NOW) == []


def test_prn_generates_nothing():
    assert expand_prescription(rx([med("PRN", [])]), date(2026, 11, 29), 7, NOW) == []


def test_multi_drug():
    meds = [med("FIXED", [{"fromDay": 1, "times": ["08:00"], "qty": 1}], "a"), med("FIXED", [{"fromDay": 1, "times": ["08:00", "21:00"], "qty": 1}], "b")]
    assert len(expand_prescription(rx(meds), date(2026, 11, 29), 1, NOW)) == 3


def test_skip_past_doses():
    late = datetime(2026, 11, 29, 10, 0, tzinfo=UTC)       # 15:30 IST: 08:00 IST already gone
    m = med("FIXED", [{"fromDay": 1, "times": ["08:00", "20:00"], "qty": 1}])
    items = expand_prescription(rx([m]), date(2026, 11, 29), 1, late)
    assert [i["scheduledAt"] for i in items] == ["2026-11-29T14:30:00Z"]
    assert len(expand_prescription(rx([m]), date(2026, 11, 29), 1, late, skip_past=False)) == 2


def test_deterministic_ids_make_generation_idempotent():
    m = med("FIXED", [{"fromDay": 1, "times": ["08:00"], "qty": 1}])
    a = expand_prescription(rx([m]), date(2026, 11, 29), 3, NOW)
    b = expand_prescription(rx([m]), date(2026, 11, 29), 3, NOW)
    assert [x["sk"] for x in a] == [x["sk"] for x in b]
    assert a[0]["doseId"] == dose_id_for("rx1", "m1", a[0]["scheduledAt"])
    assert parse_iso(a[0]["scheduledAt"])
