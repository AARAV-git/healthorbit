#!/usr/bin/env python3
"""Seed demo data: users in every role, linked patients, prescriptions, 30 days of dose history
(with missed doses + reasons), dispense records and follow-ups.

Usage:
  python scripts/seed_data.py --region ap-south-1                       # DB rows only (fake user ids)
  python scripts/seed_data.py --region ap-south-1 --pool-id <UserPoolId> # also creates real Cognito logins

Demo password for every Cognito user: HealthOrbit#2026
"""
import argparse
import os
import random
import sys
import uuid
from datetime import timedelta

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from common import db                                                    # noqa: E402
from common.constants import (IST, DoseStatus, iso_utc, now_utc, parse_iso)  # noqa: E402
from common.dose_generator import expand_prescription                    # noqa: E402

PASSWORD = "HealthOrbit#2026"
random.seed(42)


def make_user(args, name, email, role, org_id=None, phone=None):
    uid = f"demo-{role.lower()}-{email.split('@')[0]}"
    if args.pool_id:
        import boto3
        idp = boto3.client("cognito-idp", region_name=args.region)
        try:
            idp.admin_create_user(UserPoolId=args.pool_id, Username=email, MessageAction="SUPPRESS",
                                  UserAttributes=[{"Name": "email", "Value": email}, {"Name": "email_verified", "Value": "true"},
                                                  {"Name": "name", "Value": name}])
        except idp.exceptions.UsernameExistsException:
            pass
        idp.admin_set_user_password(UserPoolId=args.pool_id, Username=email, Password=PASSWORD, Permanent=True)
        idp.admin_add_user_to_group(UserPoolId=args.pool_id, Username=email, GroupName=role)
        attrs = idp.admin_get_user(UserPoolId=args.pool_id, Username=email)["UserAttributes"]
        uid = next(a["Value"] for a in attrs if a["Name"] == "sub")
    db.put_item("users", {"userId": uid, "name": name, "role": role, "email": email, "phone": phone,
                          "language": "en", "orgId": org_id, "consentAt": iso_utc(now_utc()), "createdAt": iso_utc(now_utc())})
    print(f"  user {role:<14} {email}")
    return uid


def link(patient, user, relation):
    db.put_item("care-links", {"patientId": patient, "linkedUserId": user, "relation": relation, "status": "ACTIVE",
                               "notifyOnMissed": True, "grantedAt": iso_utc(now_utc())})


def rx(patient, doctor, condition, ctype, start, meds, end=None):
    p = {"patientId": patient, "prescriptionId": f"rx_{uuid.uuid4().hex[:10]}", "physicianId": doctor,
         "condition": condition, "conditionType": ctype, "startDate": start.isoformat(), "status": "ACTIVE",
         "medications": meds, "createdAt": iso_utc(now_utc())}
    if end:
        p["endDate"] = end.isoformat()
    db.put_item("prescriptions", p)
    return p


def history(presc, miss_rate, reasons):
    """Generate doses from startDate; resolve past ones as TAKEN/MISSED, leave future ones pending."""
    now = now_utc()
    start = parse_iso_date(presc["startDate"])
    items = expand_prescription(presc, start, days=(now.astimezone(IST).date() - start).days + 7, now=now, skip_past=False)
    stats = {"taken": 0, "missed": 0, "pending": 0}
    for d in items:
        sched = parse_iso(d["scheduledAt"])
        if sched > now:
            stats["pending"] += 1
            continue
        d.pop("pendingKey", None)
        if random.random() < miss_rate:
            d.update(status=DoseStatus.MISSED, reasonCode=random.choices(*zip(*reasons))[0],
                     respondedAt=iso_utc(sched + timedelta(minutes=30)), alertSent=True, reminderSent=True)
            stats["missed"] += 1
        else:
            d.update(status=DoseStatus.TAKEN, takenAt=iso_utc(sched + timedelta(minutes=random.randint(0, 20))), reminderSent=True)
            stats["taken"] += 1
    db.batch_put("dose-events", items)
    return stats


def parse_iso_date(s):
    from datetime import date
    return date.fromisoformat(s)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--region", default="ap-south-1")
    ap.add_argument("--pool-id")
    args = ap.parse_args()
    os.environ.setdefault("AWS_DEFAULT_REGION", args.region)
    today = now_utc().astimezone(IST).date()
    print("Seeding HealthOrbit demo data...")

    hosp = {"orgId": "org_demo_hospital", "type": "HOSPITAL", "name": "Sunrise Hospital", "city": "Mumbai"}
    pharm = {"orgId": "org_demo_pharmacy", "type": "PHARMACY", "name": "CityCare Pharmacy", "city": "Mumbai"}
    db.put_item("organizations", hosp); db.put_item("organizations", pharm)

    admin = make_user(args, "Hema Admin", "admin@healthorbit.demo", "HOSPITAL_ADMIN", hosp["orgId"])
    doc = make_user(args, "Dr. Anil Mehta", "dr.mehta@healthorbit.demo", "PHYSICIAN", hosp["orgId"])
    phm = make_user(args, "Pooja Shah", "pharmacist@healthorbit.demo", "PHARMACIST", pharm["orgId"])
    p1 = make_user(args, "Ramesh Patil", "ramesh@healthorbit.demo", "PATIENT", phone="+919800000001")
    p2 = make_user(args, "Sunita Rao", "sunita@healthorbit.demo", "PATIENT", phone="+919800000002")
    fam = make_user(args, "Anita Patil (daughter)", "anita@healthorbit.demo", "CAREGIVER")

    for pat in (p1, p2):
        link(pat, doc, "PHYSICIAN"); link(pat, phm, "PHARMACIST")
    link(p1, fam, "FAMILY")

    # Patient 1: chronic - diabetes + hypertension, medium adherence, mostly forgetting
    r1 = rx(p1, doc, "Type 2 Diabetes + Hypertension", "CHRONIC", today - timedelta(days=30), [
        {"medId": "med_metformin", "name": "Metformin", "strength": "500mg", "form": "tablet", "scheduleType": "FIXED",
         "schedule": [{"fromDay": 1, "times": ["08:00", "20:00"], "qty": 1}]},
        {"medId": "med_amlodipine", "name": "Amlodipine", "strength": "5mg", "form": "tablet", "scheduleType": "FIXED",
         "schedule": [{"fromDay": 1, "times": ["09:00"], "qty": 1}]}])
    s1 = history(r1, 0.22, [("FORGOT", 6), ("RAN_OUT", 2), ("SIDE_EFFECTS", 2), ("COST", 1)])

    # Patient 2: acute TB-style intensive phase then continuation (variable + tapering doses)
    r2 = rx(p2, doc, "Pulmonary TB", "ACUTE", today - timedelta(days=30), [
        {"medId": "med_rhze", "name": "RHZE combination", "strength": "FDC", "form": "tablet", "scheduleType": "VARIABLE",
         "schedule": [{"fromDay": 1, "toDay": 20, "times": ["07:30"], "qty": 4}, {"fromDay": 21, "times": ["07:30"], "qty": 3}]},
        {"medId": "med_prednisolone", "name": "Prednisolone", "strength": "10mg", "form": "tablet", "scheduleType": "TAPERING",
         "schedule": [{"fromDay": 1, "toDay": 10, "times": ["08:00", "14:00"], "qty": 2},
                      {"fromDay": 11, "toDay": 20, "times": ["08:00"], "qty": 2},
                      {"fromDay": 21, "toDay": 30, "times": ["08:00"], "qty": 1}]}],
        end=today + timedelta(days=150))
    s2 = history(r2, 0.08, [("SIDE_EFFECTS", 5), ("FORGOT", 3), ("FELT_BETTER", 2), ("UNWELL", 1)])
    print(f"  doses patient1 {s1}\n  doses patient2 {s2}")

    for pat, pr, med, d_ago, days in [(p1, r1, "med_metformin", 25, 30), (p1, r1, "med_amlodipine", 25, 30),
                                      (p2, r2, "med_rhze", 20, 21)]:
        t = iso_utc(now_utc() - timedelta(days=d_ago)); rid = uuid.uuid4().hex[:8]
        db.put_item("dispense-records", {"patientId": pat, "sk": f"{t}#{rid}", "recordId": rid, "dispensedAt": t, "pharmacistId": phm,
                                         "pharmacyId": pharm["orgId"], "prescriptionId": pr["prescriptionId"], "medId": med,
                                         "medName": next(m["name"] for m in pr["medications"] if m["medId"] == med),
                                         "qty": days * 2, "daysSupply": days, "batchNo": f"B{random.randint(1000, 9999)}",
                                         "expiresOn": (today + timedelta(days=400)).isoformat()})

    fdate = (today - timedelta(days=15)).isoformat()
    db.put_item("followups", {"patientId": p1, "sk": f"{fdate}#seed0001", "followUpId": "seed0001", "physicianId": doc,
                              "adherencePct": 74.5, "notes": "Missing evening doses; discussed pill organiser. BP stable.",
                              "nextFollowUpDate": (today + timedelta(days=15)).isoformat(), "status": "COMPLETED",
                              "createdAt": iso_utc(now_utc())})
    print("Done. Log in with any demo email above, password:", PASSWORD if args.pool_id else "(run with --pool-id to create logins)")


if __name__ == "__main__":
    main()
