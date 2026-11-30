<div align="center">

# 🛰️ HealthOrbit

### *Nobody should have to take their medicines alone.*

**A Connected Care Platform for Medication Adherence & Missed-Dose Intelligence**

[![CI](https://github.com/AARAV-git/healthorbit/actions/workflows/ci.yml/badge.svg)](https://github.com/AARAV-git/healthorbit/actions/workflows/ci.yml)
[![Deploy](https://github.com/AARAV-git/healthorbit/actions/workflows/deploy.yml/badge.svg)](https://github.com/AARAV-git/healthorbit/actions/workflows/deploy.yml)
![AWS Serverless](https://img.shields.io/badge/AWS-Serverless%20%7C%20SAM-FF9900?logo=amazonaws&logoColor=white)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![React + TypeScript](https://img.shields.io/badge/React%2018-TypeScript%20%7C%20Tailwind-61DAFB?logo=react&logoColor=black)
![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%A8%E0%A5%8D%E0%A4%A6%E0%A5%80%20%7C%20%E0%A4%AE%E0%A4%B0%E0%A4%BE%E0%A4%A0%E0%A5%80-0F766E)
![DPDP 2023](https://img.shields.io/badge/Privacy-DPDP%20Act%202023%20Consent-16A34A)

</div>

---

## 💡 The Problem We Solve

In chronic and long-term treatments like **diabetes, hypertension, and TB**, taking medicines on time is half the cure. Yet in real life, patients forget doses, run out of stock, skip tablets due to side effects, or stop once they feel slightly better.

**The gap:** Doctors and families usually find out *weeks later*—or only after an avoidable hospital visit.

**HealthOrbit** closes that loop in real time. It connects the **Patient, Family/Caretaker, Doctor, Pharmacist, and Hospital Admin** on a single consent-first platform—turning *"the patient is alone with their medicines"* into *"the whole care team is aware and ready to step in."*

---

## ⚡ How It Works (End-to-End)

```mermaid
flowchart LR
    A["🩺 Doctor writes Rx<br/>(Fixed / Variable / Tapering / PRN)"] --> B["📅 Dose Generator<br/>(7-day IST→UTC rolling window)"]
    B --> C["⏰ EventBridge Sweeper<br/>(Every 5 min via sparse due-index)"]
    C --> D["🔔 Patient Reminder<br/>(In-app + SES Email)"]
    D --> E{"Patient Action"}
    E -->|"✅ Taken"| F["📊 Adherence Updated"]
    E -->|"❌ Missed + Reason Code"| G["🚨 Alert Fan-Out<br/>(Idempotent alertSent guard)"]
    E -->|"⏳ No response (30m grace)"| G
    G --> H["👨‍👩‍👧 Family + 🩺 Doctor + 💊 Pharmacist<br/>Notified Instantly"]
    H --> I["📈 Doctor Dashboard<br/>(Adherence %, Trends & Top Reasons)"]
```

### 🎯 Signature Feature: Missed-Dose Intelligence
When a dose is missed, HealthOrbit doesn't just log a red X—it captures **why** (`FORGOT`, `SIDE_EFFECTS`, `RAN_OUT`, `COST`, `FELT_BETTER`, `UNWELL`, `OTHER`) using large, accessible tap targets, and immediately alerts the patient's active care circle so someone can act:
- **Ran out / Cost** → Pharmacist or family steps in.
- **Side effects / Felt unwell** → Doctor adjusts dosage or follows up.
- **Forgot** → Caregiver checks in; doctor sees evening-dose drop-offs in weekly trends.

---

## 👥 Five Roles, One Synchronized Orbit

| Role | What They Do in HealthOrbit |
|---|---|
| 🧑 **Patient** | View today's doses, tap **Taken** or **Missed** (with reason), inspect 30-day adherence ring & calendar, manage their **Care Circle**, switch between **English, हिन्दी, मराठी** |
| 👨‍👩‍👧 **Family / Caregiver** | Monitor linked patients in read-only mode, see 24-hour missed-dose flags, and receive instant missed-dose alerts |
| 🩺 **Physician** | Prescribe complex schedules (`FIXED`, `VARIABLE`, `TAPERING`, `PRN`), track patients sorted by lowest adherence, analyze missed-dose reason breakdowns, and log monthly follow-up notes |
| 💊 **Pharmacist** | Record dispensed medicines (`daysSupply`, batch, expiry) and track **Refills Due** within 3 days |
| 🏥 **Hospital Admin** | View hospital-wide physicians, active patient counts, and aggregate 30-day adherence on a single overview screen |

---

## 🏗️ Cloud Architecture (100% Serverless on AWS)

| Layer | AWS Service | Why It's Used |
|---|---|---|
| **Auth & RBAC** | **Amazon Cognito** | User Pool with 5 role groups (`PATIENT`, `CAREGIVER`, `PHYSICIAN`, `PHARMACIST`, `HOSPITAL_ADMIN`) + `PostConfirmation` Lambda trigger |
| **API Layer** | **Amazon API Gateway** | REST API (`prod` stage) with Cognito JWT Authorizer & strict `AllowedOrigin` CORS |
| **Compute** | **AWS Lambda (Python 3.12)** | 13 single-purpose handlers sharing `common/` modules (`db`, `auth`, `dose_generator`, `notify`, `audit`, `validators`) |
| **Database** | **Amazon DynamoDB** | 9 on-demand tables with targeted GSIs (`due-index` sparse index, `linkedUser-index`, `prescription-index`, `pharmacy-index`, `email-index`, `org-index`) + TTL on notifications |
| **Scheduling** | **Amazon EventBridge** | Single 5-minute `reminder_sweeper` rule (reminders, 30-min grace auto-miss, daily 00:xx IST window extension) + monthly summary rule |
| **Notifications** | **Amazon SES + In-App** | Swappable notification channel (`notify.py`) sending email alerts and 30-day TTL in-app notifications |
| **AI Summaries** | **Amazon Bedrock** *(optional)* | Monthly 3-sentence adherence brief for physicians using aggregate stats only (with deterministic template fallback) |
| **Web Hosting** | **Amazon S3 + CloudFront** | Private S3 bucket via Origin Access Control (OAC), HTTPS redirect, and SPA `403/404 → /index.html` routing |
| **Observability** | **Amazon CloudWatch** | Structured Lambda logs across all handlers and background sweepers |

### 📐 Design Decisions That Matter
- **IST-First, UTC-Stored:** All prescription schedules are authored in **IST (`+05:30`)**, converted to **UTC ISO-8601** strings for storage/comparison, and grouped back into IST calendar days—eliminating midnight boundary bugs.
- **Sparse `due-index`:** Only unresolved `SCHEDULED` doses carry `pendingKey = PENDING#<IST_DATE>`. Once taken or missed, `pendingKey` is removed, so the 5-minute sweeper queries a tiny partition instead of scanning `dose-events`.
- **Idempotent Everything:** Deterministic `uuid5` dose IDs + conditional DynamoDB puts prevent duplicate doses; a conditional write on `alertSent` prevents duplicate missed-dose alerts even under concurrent invocations.

---

## 🔒 Privacy & DPDP Act, 2023 Readiness

- **Explicit Consent Gate:** Newly signed-up users must accept plain-language health data consent (`ConsentPage`) before accessing the app.
- **Patient-Owned Care Circle:** Nobody can view a patient's prescriptions, doses, or adherence unless the patient invites them and they accept (`care-links` status = `ACTIVE`). Access can be revoked anytime.
- **Audit Trail:** Cross-user reads and clinical writes are recorded to `healthorbit-audit-log`.
- **Role Guardrails:** Self-signup is restricted to `PATIENT` and `CAREGIVER`; clinical/admin roles (`PHYSICIAN`, `PHARMACIST`, `HOSPITAL_ADMIN`) are provisioned via admin/seed workflows.

---

## 🚀 Quick Start & Deployment

### Prerequisites
- **AWS Account** (IAM admin user configured via `aws configure`, region `ap-south-1`)
- **AWS CLI v2**, **AWS SAM CLI**, **Python 3.12**, **Node.js 20+**
- **Amazon SES (Mumbai / `ap-south-1`)**: Verify your sender email and any demo recipient emails under **SES → Verified identities** (required while in SES Sandbox).

### Option 1: One-Command Deploy (`deploy.sh`)

```bash
SES_SENDER=you@verified-email.com ./deploy.sh
```

> On Windows PowerShell:
> ```powershell
> $env:SES_SENDER="you@verified-email.com"; bash deploy.sh
> ```

`deploy.sh` provisions S3 + CloudFront ([infra/frontend-hosting.yaml](infra/frontend-hosting.yaml)), builds & deploys the SAM backend ([backend/template.yaml](backend/template.yaml)) with locked-down CORS, writes `frontend/.env`, builds the React app, syncs to S3, and invalidates CloudFront.

### Option 2: Automated CI/CD (GitHub Actions)
- **CI** ([.github/workflows/ci.yml](.github/workflows/ci.yml)): Runs `pytest`, `tsc --noEmit`, `vite build`, and `sam validate --lint` on every push & PR.
- **CD** ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)): On every push to `main`, gates on CI and deploys the full stack to AWS. Add these repository secrets under **Settings → Secrets and variables → Actions**:
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `SES_SENDER`

---

## 🌱 Seed Realistic Demo Data

After your first deploy, populate Cognito + DynamoDB with 2 patients, 30 days of dose history, variable/tapering TB & diabetes schedules, dispense records, and follow-up notes:

```bash
cd backend
python scripts/seed_data.py --region ap-south-1 --pool-id <UserPoolId>
```

| Demo Account | Role | Scenario |
|---|---|---|
| `ramesh@healthorbit.demo` | 🧑 **Patient** | Type 2 Diabetes + Hypertension, 30 days of history (~78% adherence) |
| `sunita@healthorbit.demo` | 🧑 **Patient** | Pulmonary TB with variable RHZE + tapering Prednisolone schedules |
| `anita@healthorbit.demo` | 👨‍👩‍👧 **Family** | Linked to Ramesh (`FAMILY`), sees 24h missed-dose flags |
| `dr.mehta@healthorbit.demo` | 🩺 **Physician** | Linked to both patients at Sunrise Hospital |
| `pharmacist@healthorbit.demo` | 💊 **Pharmacist** | Linked to both patients at CityCare Pharmacy |
| `admin@healthorbit.demo` | 🏥 **Hospital Admin** | Sunrise Hospital aggregate overview |

**Demo Password (all accounts):** `HealthOrbit#2026`

> 💡 The in-app notification bell works out of the box for all accounts. To receive live SES emails, replace the demo emails in `seed_data.py` with your SES-verified addresses.

---

## 💻 Local Development & Tests

```bash
# 1. Backend unit tests (24 tests, no AWS account required)
cd backend
pip install -r requirements.txt
python -m pytest tests/ -v

# 2. Frontend dev server (points to your deployed API)
cd frontend
cp .env.example .env   # fill VITE_API_URL, VITE_USER_POOL_ID, VITE_USER_POOL_CLIENT_ID, VITE_AWS_REGION
npm install
npm run dev            # http://localhost:5173
```

---

## 🗂️ Repository Structure

```text
healthorbit/
├── .github/workflows/
│   ├── ci.yml                     # Pytest, TypeScript, Vite build, SAM validate
│   └── deploy.yml                 # Full AWS CI/CD pipeline on push to main
├── deploy.sh                      # 5-step one-command local deploy script
├── infra/
│   └── frontend-hosting.yaml      # Private S3 + CloudFront OAC + SPA error routing
├── backend/
│   ├── template.yaml              # Cognito, API Gateway, 9 DynamoDB tables, 13 Lambdas, EventBridge
│   ├── samconfig.toml             # SAM CLI defaults (healthorbit / ap-south-1)
│   ├── requirements.txt           # boto3, pytest
│   ├── scripts/seed_data.py       # Demo users, care links, 30-day history
│   ├── tests/                     # Dose generator, adherence math, access control tests
│   └── src/
│       ├── common/                # constants, db, auth, responses, validators, notify, dose_generator, audit
│       └── handlers/              # 13 Lambda handlers (users, orgs, care_links, prescriptions, doses, ...)
└── frontend/
    ├── public/manifest.json       # Installable PWA manifest
    └── src/
        ├── api/                   # Typed API clients (one per backend handler)
        ├── auth/                  # Amplify Cognito AuthContext + ProtectedRoute
        ├── components/            # MissedReasonModal, ScheduleBuilder, Adherence charts, CareCircle
        ├── hooks/                 # TanStack Query hooks (1-min dose polling, 30s notifications)
        ├── i18n/                  # English (en), Hindi (hi), Marathi (mr)
        └── pages/                 # Role-specific screens for all 5 personas
```

---

<div align="center">

Built with ❤️ on **AWS Serverless** so nobody has to take their medicines alone.

</div>
