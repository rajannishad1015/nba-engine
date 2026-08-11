# Antigravity Kickoff Prompt — NBA Engine

Paste this as your first instruction to Antigravity (after it has read `prd.md`).

---

You have been given `prd.md` — the full Product Requirements Document for the **Next Best Action (NBA) Engine**, an AI/ML-powered banking platform with two applications: a customer-facing **User App** (full banking app) and an internal **Admin App** (receives all data, predictions, and campaign controls).

Your job is to scaffold and build this project end-to-end, following the PRD exactly. Do not skip sections of the PRD — treat every module listed under "Functional Requirements" (sections 8 and 9) as mandatory scope, not optional.

## 1. Read first, then plan
Before writing any code:
- Read `prd.md` fully.
- Produce a short build plan that maps PRD sections 8 and 9 (User App / Admin App features) to the phased milestones in section 22, and confirm the tech stack in section 17 before scaffolding anything.
- Do not silently substitute the tech stack (e.g. don't swap FastAPI for Express, or Next.js for Vite) — if you think a substitution is justified, ask me first.

## 2. Repo structure
Set up a monorepo with this top-level layout — do not deviate without asking:
```
nba-engine/
├── backend/        # FastAPI service (auth, accounts, loans, events, predictions, campaigns, admin APIs)
├── ml/              # training pipeline, model registry, SHAP explainability
├── user-app/        # React Native customer banking app
├── admin-app/       # Next.js admin console
├── infra/           # docker-compose, CI/CD, IaC
└── docs/            # prd.md and any architecture docs
```

## 3. Build order (follow PRD section 22 milestones)
Work in this sequence, and pause for my review after each phase before moving to the next:
1. **Backend core** — DB schema (section 12) + Auth (OTP/JWT) + Docker Compose for Postgres/Redis
2. **User App core** — onboarding/KYC (mock), login, dashboard, accounts, transfers
3. **Event tracking** — the behavior SDK (section 8.11) wired into every relevant screen, plus Loans/Cards modules
4. **ML pipeline v1** — training script, baseline model, MLflow tracking, SHAP, `/predictions` endpoint
5. **Admin App core** — Customer 360, NBA Dashboard
6. **Campaign Manager** — segment builder + notification integrations (start with mocked channel senders, real WhatsApp/Twilio/SendGrid wiring behind config flags)
7. **Analytics, model monitoring, audit logs**
8. **Testing + security hardening** — unit tests for every API module, RBAC checks, rate limiting
9. **Deployment setup** — GitHub Actions CI/CD, environment configs

## 4. Non-negotiables while building
- Every database table must match section 12 field-for-field unless you flag a reason to change it.
- Every API endpoint must follow the naming pattern in section 13 (`/api/v1/...`).
- RBAC permissions must match the matrix in section 18 exactly — no role should get more access than the table grants.
- All PII fields (Aadhaar/PAN, phone) must be masked in any Admin UI response unless the role has explicit full access.
- No real money movement — all transactions, transfers, and KYC verification stay mocked/simulated per PRD section 6.2, but structure the code so a real payment/KYC provider can be swapped in later (adapter pattern, not hardcoded mocks).
- Write tests alongside each module, not at the end.

## 5. What to give me after each phase
- A short summary of what was built vs. what's in the PRD for that phase (call out anything skipped or deferred).
- Any open question from PRD section 23 that you need me to resolve before continuing.
- Commands to run the phase locally (docker-compose up, migrations, seed data, etc.).

## 6. Ask before you assume
If a PRD section is ambiguous (e.g. exact WhatsApp template format, exact ML feature list), don't guess silently — list your assumption explicitly in your response and proceed, so I can correct it if wrong.

Start with Phase 1 (backend core) now and show me the DB schema and folder scaffold before writing business logic.
