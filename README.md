# 🛰️ HealthOrbit

### Your whole care team, in sync with your medicines.

> 💊 Forgot a tablet? 🔔 We remind you. 😟 Still missed? 👨‍👩‍👧 Your family, 🩺 doctor and 💊 pharmacist are told, so someone can help.

---

## 🤔 What problem does it solve?

People forget medicines, run out, skip them because of side effects, or stop when they feel better.
**The doctor usually never finds out**, and the treatment quietly fails.

HealthOrbit puts **everyone in one place**, so nobody is alone with their medicines.

---

## ✨ How it works (30 seconds)

```
 🩺 Doctor writes prescription
          │
          ▼
 💊 App makes a dose list (next 7 days, Indian time)
          │
          ▼
 🔔 Patient gets a reminder at every dose time
          │
   ┌──────┴───────┐
   ▼              ▼
 ✅ Taken      ❌ Missed  ──►  "Why?"  (forgot / side effects / ran out / cost ...)
                                │
                                ▼
              📣 Family + 🩺 Doctor + 💊 Pharmacist are alerted
                                │
                                ▼
              📊 Doctor sees adherence %, trends and reasons
```

If the patient does **nothing** for 30 minutes, the dose is marked **missed** automatically and the same alert goes out.

---

## 👥 Who uses it?

| | Role | What they do |
|---|---|---|
| 🧑 | **Patient** | See today's doses, tap **Taken** or **Missed**, invite their care circle |
| 👨‍👩‍👧 | **Family / Caretaker** | Watch loved ones, get a red flag when a dose is missed |
| 🩺 | **Doctor** | Write prescriptions (even complex ones), see charts, write follow-up notes |
| 💊 | **Pharmacist** | Log medicines given, see which refills are due |
| 🏥 | **Hospital admin** | One page: doctors, patients, average adherence |

> 🔒 **Privacy first:** a person can see a patient's data **only if the patient invited them and they accepted**. The patient can remove anyone at any time.

---

## 🧰 What is it built with?

| 🧩 Part | ☁️ AWS service | 💡 Why |
|---|---|---|
| Login | **Cognito** | Sign-up, sign-in, roles |
| API | **API Gateway** | Safe door to the backend |
| Code | **Lambda** (Python 3.12) | Runs only when needed |
| Data | **DynamoDB** | Fast, scales by itself |
| Clock | **EventBridge** | Wakes up every 5 minutes to send reminders |
| Email | **SES** | Missed-dose emails |
| Website | **S3 + CloudFront** | Fast and secure (HTTPS) |
| Logs | **CloudWatch** | See what happened |
| AI summary *(optional)* | **Bedrock** | Monthly summary for the doctor |

Website: **React + TypeScript + Tailwind**. Works on phones. Languages: **English, हिन्दी, मराठी**.

---

## 🚀 Deploy to AWS (easy way)

### ✅ Before you start
1. An **AWS account** (use an admin user, not root) and the **AWS CLI** set up: `aws configure` (region `ap-south-1`)
2. Install **SAM CLI**, **Python 3.12**, **Node 20**
3. In the AWS console open **SES → Verified identities** (Mumbai region) and verify:
   - your **sender** email
   - every **demo email** you will use (SES starts in "sandbox" and only sends to verified emails)

### 🎯 One command

```bash
SES_SENDER=you@example.com ./deploy.sh
```

This does everything: creates the website hosting, deploys the backend, builds the website, uploads it, and clears the cache. At the end it prints your **website link** 🎉 (the first run takes about 10 minutes).

### 🌱 Add demo data (first time only)

```bash
cd backend
python scripts/seed_data.py --region ap-south-1 --pool-id <UserPoolId>
```

(`UserPoolId` is printed at the end of `deploy.sh`.)

| Demo login | Role |
|---|---|
| `ramesh@healthorbit.demo` | 🧑 Patient (30 days of history) |
| `sunita@healthorbit.demo` | 🧑 Patient (complex tapering schedule) |
| `anita@healthorbit.demo` | 👨‍👩‍👧 Family |
| `dr.mehta@healthorbit.demo` | 🩺 Doctor |
| `pharmacist@healthorbit.demo` | 💊 Pharmacist |
| `admin@healthorbit.demo` | 🏥 Hospital admin |

Password for all: `HealthOrbit#2026`

> 💡 These demo emails are not real, so email alerts will not arrive for them. The 🔔 **bell inside the app** always works. For real emails, change the emails in the seed script to your own verified ones.

---

## 🧪 Try the main story (2 minutes)

1. 🧑 Sign in as **Ramesh** → see today's doses
2. Tap **Missed** → pick a reason → **Submit**
3. 🩺 Sign in as **Dr. Mehta** → the bell lights up → open **Ramesh** → charts and the reason breakdown show the new miss
4. 👨‍👩‍👧 Sign in as **Anita** → red flag on Ramesh's card
5. 🌐 Switch language to **हिन्दी** or **मराठी** on the patient screens

---

## 🔁 Update later

Changed some code? Run the same command again:

```bash
SES_SENDER=you@example.com ./deploy.sh
```

Go back to a working version: `git checkout <good-commit> && SES_SENDER=... ./deploy.sh`
Tag a good version before a demo: `git tag demo-ready`.

> ⚠️ Never edit Lambda code in the AWS console. It is overwritten on the next deploy.

---

## 💻 Run on your computer (for developers)

```bash
# Backend tests (no AWS needed)
cd backend && pip install -r requirements.txt && pytest tests

# Website (uses your deployed backend)
cd frontend && cp .env.example .env   # fill in the 4 values from deploy output
npm install && npm run dev            # http://localhost:5173
```

To call the live API from your laptop, re-deploy with `AllowedOrigin=http://localhost:5173`.

---

## 🗂️ Folder map

```
healthorbit/
├── deploy.sh                 ← one-command deploy
├── infra/
│   └── frontend-hosting.yaml ← S3 + CloudFront for the website
├── backend/                  ← Python on Lambda (AWS SAM)
│   ├── template.yaml         ← ALL backend AWS resources
│   ├── src/common/           ← shared code (db, auth, dose generator, notify...)
│   ├── src/handlers/         ← one Lambda per feature (13)
│   ├── scripts/seed_data.py  ← demo data
│   └── tests/                ← dose schedule, adherence maths, who-can-see-whom
└── frontend/                 ← React website
    └── src/
        ├── api/              ← one file per backend feature
        ├── auth/             ← login state + route protection
        ├── components/       ← buttons, cards, charts, dose cards, forms
        ├── pages/            ← screens for every role
        └── i18n/             ← English, Hindi, Marathi texts
```

---

## 🛟 Something not working?

| 😕 Problem | 🔧 Likely fix |
|---|---|
| Login works but every call fails with **401** | The ID token must be used (the app does this). Check `VITE_USER_POOL_CLIENT_ID` |
| Browser shows a **CORS error** | `AllowedOrigin` must be exactly your website link. Run `./deploy.sh` again |
| New user has **no role** | The sign-up trigger failed. Check the CloudWatch log of `PostConfirmationFunction`, then sign out and in |
| **No emails** | Sender or recipient not verified in SES (Mumbai), or check spam. The in-app 🔔 still works |
| Page refresh gives **AccessDenied** | Re-run `./deploy.sh` (CloudFront must send unknown paths to `index.html`) |
| Old design still showing | CloudFront cache. `deploy.sh` clears it; wait 1 minute |
| **No reminders** | EventBridge rule disabled, or doses have no `pendingKey` |
| Doses at the **wrong time** | Times are entered in **IST** and stored in UTC. See `common/constants.py` |
| Deploy ends in `ROLLBACK_COMPLETE` | CloudFormation → Events → the first red line is the real error. Then `sam delete` and deploy again |

---

## 💰 Cost and clean-up

Demo traffic costs very little (all services are pay-per-use). Set a **Billing budget alert** (for example ₹500) first.

When you are done:

```bash
sam delete --stack-name healthorbit --region ap-south-1
aws s3 rm s3://<bucket-name> --recursive        # name is in the healthorbit-web stack output
aws cloudformation delete-stack --stack-name healthorbit-web --region ap-south-1
```

---

## 🔐 Good to know (safety notes)

- Only **Patient** and **Family** can sign up on their own. Doctors, pharmacists and hospital admins are created by an admin (or the seed script). A real product would also check the doctor's **medical registration number**.
- Data is used only with the patient's consent (**DPDP Act, 2023**). The first screen after sign-up asks for it, and every access by another person is written to an audit log.
- Never commit `.env` files or AWS keys to Git.

Made with ❤️ so that nobody has to take their medicines alone.
