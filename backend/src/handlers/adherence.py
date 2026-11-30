"""GET /patients/{patientId}/adherence?days=30, GET /patients/summary, GET /hospital/overview."""
from collections import Counter, defaultdict
from datetime import timedelta

from common import audit, db
from common.auth import assert_patient_access, current_user, require_role
from common.constants import REASON_LABELS, DoseStatus, LinkStatus, Relation, Role, ist_date, iso_utc, now_utc, parse_iso
from common.responses import ApiError, api, ok, path_param, query_param, route


def _pct(taken, missed):
    total = taken + missed
    return round(100.0 * taken / total, 1) if total else None


def compute_adherence(doses: list) -> dict:
    """Pure function. Only resolved doses (TAKEN/MISSED) count; pending doses are ignored."""
    resolved = [d for d in doses if d.get("status") in (DoseStatus.TAKEN, DoseStatus.MISSED)]
    taken = sum(1 for d in resolved if d["status"] == DoseStatus.TAKEN)
    missed = len(resolved) - taken

    by_med = defaultdict(lambda: {"taken": 0, "missed": 0, "medName": ""})
    by_day = defaultdict(lambda: {"taken": 0, "missed": 0})
    reasons = Counter()
    for d in resolved:
        key = "taken" if d["status"] == DoseStatus.TAKEN else "missed"
        m = by_med[d["medId"]]
        m[key] += 1
        m["medName"] = d.get("medName", "")
        by_day[ist_date(parse_iso(d["scheduledAt"]))][key] += 1
        if key == "missed":
            reasons[d.get("reasonCode") or "NO_REASON"] += 1

    return {
        "overall": {"taken": taken, "missed": missed, "adherencePct": _pct(taken, missed)},
        "byMedicine": [{"medId": k, **v, "adherencePct": _pct(v["taken"], v["missed"])} for k, v in sorted(by_med.items())],
        "trend": [{"date": k, **v, "adherencePct": _pct(v["taken"], v["missed"])} for k, v in sorted(by_day.items())],
        "topReasons": [{"reasonCode": c, "label": REASON_LABELS.get(c, c), "count": n,
                        "pct": round(100.0 * n / missed, 1)} for c, n in reasons.most_common()] if missed else [],
    }


def fetch_window(patient_id: str, days: int) -> list:
    now = now_utc()
    start = iso_utc(now - timedelta(days=days))
    return db.query("dose-events", db.Key("patientId").eq(patient_id) & db.Key("sk").between(start, iso_utc(now) + "~"))


def _active_patient_ids(user_id: str, relation=None) -> list:
    links = db.query("care-links", db.Key("linkedUserId").eq(user_id), index="linkedUser-index")
    return [l["patientId"] for l in links if l.get("status") == LinkStatus.ACTIVE and (relation is None or l.get("relation") == relation)]


def _summary(user_id: str) -> list:
    """7-day stats for every patient the caller has an ACTIVE link to."""
    links = [l for l in db.query("care-links", db.Key("linkedUserId").eq(user_id), index="linkedUser-index") if l.get("status") == LinkStatus.ACTIVE]
    since = iso_utc(now_utc() - timedelta(hours=24))
    out = []
    for l in links:
        doses = fetch_window(l["patientId"], 7)
        stats = compute_adherence(doses)
        missed = sorted(d["scheduledAt"] for d in doses if d.get("status") == DoseStatus.MISSED)
        name = (db.get_item("users", {"userId": l["patientId"]}) or {}).get("name") or "Patient"
        out.append({"patientId": l["patientId"], "name": name, "relation": l["relation"],
                    "adherencePct": stats["overall"]["adherencePct"], "taken": stats["overall"]["taken"],
                    "missed": stats["overall"]["missed"], "missedLast24h": sum(1 for m in missed if m >= since),
                    "lastMissedAt": missed[-1] if missed else None,
                    "topReason": stats["topReasons"][0]["label"] if stats["topReasons"] else None})
    return out


def _hospital_overview(admin_id: str) -> dict:
    profile = db.get_item("users", {"userId": admin_id}) or {}
    org = db.get_item("organizations", {"orgId": profile["orgId"]}) if profile.get("orgId") else None
    if not org:
        return {"org": None, "patientCount": 0, "avgAdherence": None, "physicians": []}
    docs = [u for u in db.query("users", db.Key("orgId").eq(org["orgId"]), index="org-index") if u.get("role") == Role.PHYSICIAN]
    all_patients, taken_all, missed_all, rows = set(), 0, 0, []
    for d in docs:
        pids = _active_patient_ids(d["userId"], Relation.PHYSICIAN)
        t = m = 0
        for pid in pids:
            o = compute_adherence(fetch_window(pid, 30))["overall"]
            t, m = t + o["taken"], m + o["missed"]
            if pid not in all_patients:
                all_patients.add(pid); taken_all += o["taken"]; missed_all += o["missed"]
        rows.append({"userId": d["userId"], "name": d.get("name"), "patientCount": len(pids), "avgAdherence": _pct(t, m)})
    return {"org": org, "patientCount": len(all_patients), "avgAdherence": _pct(taken_all, missed_all), "physicians": rows}


@api
def handler(event, context):
    method, resource = route(event)

    if resource == "/patients/summary":
        user = require_role(event, Role.PHYSICIAN, Role.CAREGIVER, Role.PHARMACIST)
        return ok({"patients": _summary(user["userId"])})

    if resource == "/hospital/overview":
        admin = require_role(event, Role.HOSPITAL_ADMIN)
        return ok(_hospital_overview(admin["userId"]))

    user = current_user(event)
    patient_id = path_param(event, "patientId")
    assert_patient_access(user["userId"], patient_id)
    try:
        days = int(query_param(event, "days", 30))
    except ValueError:
        raise ApiError(400, "VALIDATION_ERROR", "days must be an integer")
    days = max(1, min(days, 180))
    result = compute_adherence(fetch_window(patient_id, days))
    if user["userId"] != patient_id:
        audit.record(patient_id, user["userId"], "ADHERENCE_VIEWED", {"days": days})
    return ok({"patientId": patient_id, "days": days, **result})
