import os, sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from handlers.adherence import compute_adherence  # noqa: E402


def d(status, med="m1", at="2026-11-20T02:30:00Z", reason=None):
    x = {"status": status, "medId": med, "medName": med.upper(), "scheduledAt": at}
    if reason:
        x["reasonCode"] = reason
    return x


def test_empty():
    r = compute_adherence([])
    assert r["overall"] == {"taken": 0, "missed": 0, "adherencePct": None}
    assert r["topReasons"] == [] and r["trend"] == []


def test_overall_and_pending_ignored():
    doses = [d("TAKEN")] * 3 + [d("MISSED", reason="FORGOT")] + [d("SCHEDULED")] * 5
    r = compute_adherence(doses)
    assert r["overall"] == {"taken": 3, "missed": 1, "adherencePct": 75.0}


def test_per_medicine():
    r = compute_adherence([d("TAKEN", "a"), d("TAKEN", "a"), d("MISSED", "b", reason="COST"), d("TAKEN", "b")])
    by = {m["medId"]: m for m in r["byMedicine"]}
    assert by["a"]["adherencePct"] == 100.0 and by["b"]["adherencePct"] == 50.0


def test_reasons_ranked_with_no_reason_bucket():
    doses = [d("MISSED", reason="FORGOT")] * 3 + [d("MISSED", reason="COST"), d("MISSED")]
    r = compute_adherence(doses)["topReasons"]
    assert r[0]["reasonCode"] == "FORGOT" and r[0]["count"] == 3 and r[0]["pct"] == 60.0
    assert {x["reasonCode"] for x in r} == {"FORGOT", "COST", "NO_REASON"}


def test_trend_groups_by_ist_day():
    # 19:00 UTC on the 20th is 00:30 IST on the 21st
    r = compute_adherence([d("TAKEN", at="2026-11-20T02:30:00Z"), d("MISSED", at="2026-11-20T19:00:00Z")])
    assert [t["date"] for t in r["trend"]] == ["2026-11-20", "2026-11-21"]
    assert r["trend"][1]["adherencePct"] == 0.0
