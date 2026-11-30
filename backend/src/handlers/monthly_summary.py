"""Optional, EventBridge monthly. Bedrock writes a short adherence summary for each doctor.

Only aggregate statistics are sent to the model (no names / identifiers). Falls back to a
plain template if Bedrock is unavailable, so the doctor always gets a summary.
"""
import json
import logging
import os

from common import db, notify
from common.constants import LinkStatus, NotificationType, Relation
from handlers.adherence import compute_adherence, fetch_window

log = logging.getLogger()


def _template(stats: dict) -> str:
    o = stats["overall"]
    reasons = ", ".join(f"{r['label']} ({r['count']})" for r in stats["topReasons"][:3]) or "none recorded"
    return (f"Last 30 days: adherence {o['adherencePct']}% ({o['taken']} taken, {o['missed']} missed). "
            f"Top reasons for missed doses: {reasons}.")


def _bedrock_summary(stats: dict) -> str:
    import boto3
    prompt = ("You are helping a doctor prepare a monthly follow-up. In 3 short sentences, summarise this patient's "
              "30-day medication adherence statistics, highlight the main concern and suggest one talking point. "
              "Do not diagnose.\n" + json.dumps({k: stats[k] for k in ("overall", "byMedicine", "topReasons")}))
    resp = boto3.client("bedrock-runtime").converse(
        modelId=os.environ["BEDROCK_MODEL_ID"], messages=[{"role": "user", "content": [{"text": prompt}]}],
        inferenceConfig={"maxTokens": 300, "temperature": 0.2})
    return resp["output"]["message"]["content"][0]["text"].strip()


def handler(event, context):
    links = db.scan("care-links", db.Attr("relation").eq(Relation.PHYSICIAN) & db.Attr("status").eq(LinkStatus.ACTIVE))
    sent = 0
    for link in links:
        try:
            stats = compute_adherence(fetch_window(link["patientId"], 30))
            if stats["overall"]["adherencePct"] is None:
                continue
            try:
                text = _bedrock_summary(stats)
            except Exception:  # noqa: BLE001
                log.exception("Bedrock failed, using template")
                text = _template(stats)
            patient = db.get_item("users", {"userId": link["patientId"]}) or {}
            notify.notify_user(link["linkedUserId"], NotificationType.FOLLOWUP_DUE,
                               f"Monthly summary for {patient.get('name', 'patient')}: {text}",
                               patient_id=link["patientId"], subject="HealthOrbit: monthly adherence summary")
            sent += 1
        except Exception:  # noqa: BLE001
            log.exception("summary failed for %s", link.get("patientId"))
    return {"summaries": sent}
