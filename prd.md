# Product Requirements Document (PRD)
## Next Best Action (NBA) Engine — Intelligent Banking Platform

---

## 0. Document Control

| Field | Value |
|---|---|
| Document Title | PRD — NBA Engine (User Banking App + Admin Console) |
| Version | 1.0 |
| Status | Draft for Development |
| Author | Rajan |
| Product Type | AI/ML-powered Banking Platform (2 applications) |
| Last Updated | August 2026 |

---

## 1. Executive Summary

The **Next Best Action (NBA) Engine** is an AI/ML-powered decision intelligence platform built on top of a full-featured digital banking product. The platform consists of **two applications**:

1. **User App** — a complete banking application that end customers use for everyday banking (accounts, transfers, loans, cards, investments, bill payments) while silently generating behavioral data.
2. **Admin App** — an internal console where all customer data, behavioral events, and ML-generated "next best action" predictions land, and from where the bank's marketing/ops/data teams act on those predictions (view customers, trigger campaigns, monitor models).

The two apps are connected by a shared backend and an ML pipeline: everything the customer does in the User App becomes an event; the ML model turns those events into a prediction; the Admin App is where that prediction is reviewed, acted upon, or automated into a live campaign (WhatsApp/SMS/Email/Push).

---

## 2. Problem Statement

Banks send generic offers to all customers, resulting in low conversion, wasted marketing spend, and poor customer experience. Customer behavioral data (app clicks, EMI calculator usage, page visits) is collected but rarely converted into real-time, individualized action. There is no single platform where a customer's banking activity automatically flows into a system that tells the bank exactly *what* to offer, *when*, and *through which channel* — and where the operations team can monitor and act on that intelligence.

---

## 3. Goals & Objectives

- Build a fully functional banking app for end users covering core banking journeys.
- Track every meaningful user interaction as a behavioral event.
- Feed those events into an ML pipeline that predicts the Next Best Action per customer (product + channel + timing + offer + acceptance probability).
- Give the bank's internal team (Admin App) full visibility into customer-level predictions, and tools to convert predictions into real campaigns.
- Automate the send of personalized offers through WhatsApp/SMS/Email/Push based on model output.
- Continuously improve the model using campaign response feedback (closed-loop learning).

---

## 4. Success Metrics (KPIs)

| Metric | Target |
|---|---|
| Offer acceptance rate (vs. blanket campaigns) | +25–40% improvement |
| Marketing cost per conversion | −30% |
| Customer churn (predicted at-risk segment) | −15% |
| Model prediction latency (API response) | < 300 ms (p95) |
| App crash-free sessions | > 99.5% |
| NBA recommendation coverage (customers with a live prediction) | > 90% of active users |
| Admin campaign turnaround (segment → live campaign) | < 10 minutes |

---

## 5. Target Users & Personas

### 5.1 End Customer (User App)
- Retail banking customer (salaried/self-employed), uses mobile banking daily/weekly.
- Wants fast, simple banking + relevant offers, not spam.
- Persona example: **Raj**, 29, salaried, ₹90,000/month, exploring a Home Loan.

### 5.2 Admin Personas (Admin App)
| Role | Needs |
|---|---|
| **Marketing Manager** | See which customers to target, launch campaigns, track ROI |
| **Data/ML Analyst** | Monitor model performance, retrain, review SHAP explanations |
| **Relationship Manager / Support** | View a single customer's 360° profile and recommended action |
| **Super Admin / Compliance** | Manage roles, access, audit logs, data governance |

---

## 6. Scope

### 6.1 In Scope
- User-facing banking app (accounts, transfers, cards, loans, investments, offers tab)
- Behavioral event tracking SDK inside the User App
- Admin console (customer 360, NBA dashboard, campaign manager, model monitoring, analytics)
- ML pipeline: training, serving, explainability, retraining
- Notification/channel integrations (WhatsApp, SMS, Email, Push)
- RBAC-based admin access
- Audit logging and compliance basics

### 6.2 Out of Scope (Phase 1)
- Real money movement / actual core banking integration (simulated transactions only)
- Physical card issuance / ATM network
- Multi-currency / international transfers
- Native chatbot / voice banking (future scope)
- Full regulatory certification (RBI/PCI-DSS actual audit) — architecture will be *compliance-aware*, not certified

---

## 7. Product Overview — The Two Applications

```
+-------------------------+        events        +---------------------------+
|        USER APP          |  --------------------> |      SHARED BACKEND        |
|  (Customer Banking App)   |                       |   FastAPI + PostgreSQL     |
|  - Accounts, Transfers    | <-------------------- |   + ML Model + Redis       |
|  - Loans, Cards, FD       |     offers/predictions +-------------+---------------+
|  - Offers tab (NBA)       |                                       |
+-------------------------+                                        |
                                                                     | predictions,
                                                                     | campaign data
                                                          +----------v-----------+
                                                          |        ADMIN APP        |
                                                          |  - Customer 360          |
                                                          |  - NBA Dashboard         |
                                                          |  - Campaign Manager      |
                                                          |  - Model Monitoring      |
                                                          |  - Analytics & Reports   |
                                                          +--------------------------+
```

---

## 8. Functional Requirements — USER APP (Customer Banking App)

### 8.1 Onboarding & KYC
- Mobile number registration + OTP verification
- e-KYC simulation (PAN/Aadhaar number entry + format validation, mock verification API)
- Selfie-based liveness check (mock/stub service, pluggable with real KYC vendor later)
- Set MPIN (4/6-digit transaction PIN) and biometric (Face ID/Fingerprint) login
- Account creation confirmation + welcome screen

### 8.2 Authentication & Security
- Login via MPIN, biometric, or OTP
- Session timeout & auto-logout
- Device binding (one active trusted device, option to register new device via OTP)
- Forgot MPIN / reset flow
- 2FA for high-risk actions (large transfers, adding a payee)

### 8.3 Dashboard (Home Screen)
- Account balance summary (all linked accounts)
- Quick actions: Send Money, Pay Bills, Recharge, Apply for Loan
- **Personalized Offers carousel** — powered directly by the NBA Engine (this is the customer-facing surface of the ML predictions)
- Recent transactions preview
- Notification bell (in-app inbox)

### 8.4 Accounts Module
- View account details (Savings/Current)
- Mini statement (last 10 transactions) and full statement (date range, downloadable PDF/CSV)
- Balance refresh, account nickname/edit

### 8.5 Fund Transfer
- Add/manage payees (own bank + other bank via mock IMPS/NEFT/RTGS)
- UPI-style simulated instant transfer (VPA-like ID, QR code scan/generate)
- Transaction confirmation, receipt, and status tracking
- Scheduled/recurring transfers

### 8.6 Bill Payments & Recharge
- Utility bill payment (electricity, water, gas — mock billers)
- Mobile/DTH recharge
- Saved billers, auto-pay setup

### 8.7 Loans Module (core NBA touchpoint)
- Loan product catalog: Home Loan, Personal Loan, Car Loan, Education Loan
- **EMI Calculator** (principal, tenure, interest rate → EMI; every use is tracked as a behavioral event)
- Eligibility checker (based on salary, credit score, existing obligations)
- Loan application flow: product selection → eligibility → document upload (mock) → e-sign → submission
- Application status tracker
- Pre-approved loan offers surfaced when NBA engine predicts high propensity

### 8.8 Cards Module
- View linked debit/credit cards (masked number, expiry, limit)
- Block/unblock card, set/change PIN
- Adjust spending limits (domestic/international/online toggle)
- Card statement & rewards points view
- Pre-approved credit card upgrade offers (NBA-driven)

### 8.9 Investments & Deposits
- Fixed Deposit (FD) / Recurring Deposit (RD) — create, view, break/withdraw
- Mutual fund/investment catalog (browse only, mock purchase flow)
- Investment recommendations (NBA-driven, e.g., "you have surplus balance — start an RD")

### 8.10 Offers & Recommendations Tab
- Dedicated tab showing all currently active personalized offers for the logged-in customer, sourced from the `predictions` service in real time
- Each offer shows: product, short reason ("Based on your recent activity"), CTA button
- Accept/Dismiss actions on an offer are captured as feedback events (used to retrain the model)

### 8.11 Behavioral Event Tracking (invisible to the user)
- Lightweight event-tracking SDK embedded across the app
- Captures: screen views, session start/end, EMI calculator usage, loan page visits, application starts/abandons, offer impressions/clicks/dismissals, transaction patterns, login frequency, feature usage
- Every event stored with `customer_id`, `event_type`, `metadata`, `timestamp`, `session_id`

### 8.12 Support & Notifications
- In-app FAQ / Help Center
- Chat with support (mock/live-agent stub, extensible to chatbot later)
- Push notification inbox (offers, transaction alerts, application status updates)
- Push notification opt-in/out per category

### 8.13 Profile & Settings
- View/edit profile (name, email, address — non-KYC fields only)
- Manage linked devices
- Notification preferences
- Language preference (Hindi/English toggle)
- Logout / delete account request

---

## 9. Functional Requirements — ADMIN APP (Internal Console)

### 9.1 Admin Authentication & Access
- Admin login (email + password + mandatory 2FA)
- Role-Based Access Control (RBAC): Super Admin, Marketing Manager, Data Analyst, Relationship Manager, Support Viewer
- Session management, forced logout on role change

### 9.2 Customer 360° View
- Search/filter customers by ID, phone, name, segment
- Full profile: demographics, account summary, product holdings, transaction history
- Behavioral timeline: chronological feed of every tracked event for that customer
- Current NBA recommendation card: predicted action, recommended channel, best time to contact, offer amount, acceptance probability, SHAP-based explanation ("why this recommendation")
- Manual override: admin can accept, edit, or reject the model's recommendation before it goes live

### 9.3 NBA Dashboard (core admin screen)
- Table/grid of all customers with: predicted next action, confidence score, recommended channel, predicted best contact time, status (Not sent / Sent / Responded / Converted)
- Filters: product type, confidence threshold, region, segment, date range
- Bulk actions: select customers → trigger campaign → choose channel/template
- Sort by highest-propensity customers first

### 9.4 Segment Builder
- Create custom customer segments using rule-based filters (e.g., "credit score > 750 AND visited Home Loan page ≥ 3 times in 7 days")
- Save segments for reuse in campaigns
- Segment size preview before saving

### 9.5 Campaign Manager
- Create campaign: name, target segment (or NBA-predicted list), channel (WhatsApp/SMS/Email/Push), message template, schedule (immediate or scheduled)
- Template editor with variable placeholders (e.g., `{{customer_name}}`, `{{offer_amount}}`)
- Campaign approval workflow (Marketing Manager creates → Super Admin approves, configurable)
- Campaign status tracking: Draft, Scheduled, Live, Completed
- Post-campaign report: sent, delivered, opened/clicked, converted, revenue impact

### 9.6 Model Monitoring & MLOps View
- Current live model version, training date, key metrics (AUC, precision, recall, F1)
- Feature importance / SHAP summary plots
- Data & prediction drift alerts (flag when live data distribution diverges from training data)
- Retraining trigger (manual button + scheduled auto-retrain config)
- Model version history and rollback option

### 9.7 Analytics & Reporting
- Conversion funnel: Prediction generated → Offer sent → Opened → Accepted → Converted
- Channel performance comparison (WhatsApp vs SMS vs Email vs Push)
- Revenue impact dashboard (estimated incremental revenue from NBA-driven offers vs baseline)
- Churn-risk customer list with drill-down
- Exportable reports (CSV/PDF), scheduled email reports to stakeholders

### 9.8 Notification & Channel Configuration
- Configure API keys/credentials for WhatsApp Business API, Twilio (SMS), SendGrid (Email), FCM (Push)
- Manage reusable message templates per channel, with approval status (for WhatsApp template compliance)

### 9.9 User & Role Management
- Add/remove admin users, assign roles
- Permission matrix editor (per module: view/edit/approve/delete)

### 9.10 Audit Logs & Compliance
- Every admin action logged: who, what, when, before/after value
- Searchable/filterable audit trail
- Data access logs for customer PII (who viewed which customer record)

### 9.11 Data Pipeline / System Health Monitoring
- Status of data ingestion (events pipeline lag), ETL job health
- API uptime and latency dashboard (basic system health widget)

---

## 10. Key User Flows

**Flow A — Customer discovers a loan offer**
1. Raj opens User App → uses EMI Calculator on Home Loan page 3 times over a week (events logged)
2. Event pipeline sends data to backend → feature store updates Raj's profile
3. ML model scores Raj → high propensity for Home Loan (91%) → recommends WhatsApp channel, 8 PM
4. Prediction appears in Admin App's NBA Dashboard
5. Auto-trigger rule (if configured) sends WhatsApp offer at 8 PM, or Marketing Manager reviews and manually sends
6. Raj receives WhatsApp message → taps link → opens Offers tab in User App → applies for loan
7. Application + acceptance event logged → feeds back into model as positive label

**Flow B — Admin creates a manual campaign**
1. Marketing Manager opens Segment Builder → defines "Credit Card upsell" segment
2. Reviews segment size and sample customers
3. Creates campaign, selects Email channel, writes/selects template
4. Submits for Super Admin approval → approved → campaign goes live
5. Manager monitors real-time delivery/response in Campaign Manager
6. Post-campaign report auto-generated after 7 days

**Flow C — Data Analyst monitors model health**
1. Analyst opens Model Monitoring screen
2. Sees drift alert flagged (live data diverging from training distribution)
3. Reviews SHAP feature importance shift
4. Triggers retraining job → new model version validated → promoted to production

---

## 11. System Architecture

```
+------------------+      +------------------+
|   User App        |      |   Admin App       |
| (React Native)     |      |  (Next.js Web)     |
+---------+---------+      +---------+---------+
          |  REST/HTTPS               |  REST/HTTPS
          v                           v
+-----------------------------------------------+
|              API Gateway / Nginx                |
+---------------------+---------------------------+
                       v
+-----------------------------------------------+
|           FastAPI Backend Services               |
|  Auth | Accounts | Loans | Events | Predict      |
|  Campaigns | Analytics | Admin | Notifications    |
+-------+-------------------+-------------------+--+
        v                   v                   v
+--------------+   +------------------+   +---------------+
| PostgreSQL    |   |  Redis (cache,    |   |  ML Service    |
| (primary DB)  |   |  session, queue)  |   | (model server  |
+--------------+   +------------------+   |  + SHAP)        |
                                            +-------+-------+
                                                    v
                                         +-----------------------+
                                         |  Model Registry /       |
                                         |  MLflow + Feature        |
                                         |  Store                   |
                                         +-----------------------+
        v
+-----------------------------------------------+
|     Notification Layer (async via Celery)        |
| WhatsApp API | Twilio SMS | SendGrid | FCM       |
+-----------------------------------------------+
```

---

## 12. Data Model (Core Tables)

| Table | Key Fields |
|---|---|
| `users` | id, phone, email, name, kyc_status, credit_score, salary_band, created_at |
| `accounts` | id, user_id, account_type, balance, account_number, status |
| `transactions` | id, account_id, type, amount, counterparty, status, timestamp |
| `loans` | id, user_id, product_type, amount, tenure, interest_rate, status, applied_at |
| `cards` | id, user_id, card_type, masked_number, limit, status |
| `events` | id, user_id, event_type, metadata (JSON), session_id, timestamp |
| `predictions` | id, user_id, predicted_action, channel, best_time, offer_amount, confidence_score, model_version, generated_at, status |
| `campaigns` | id, name, segment_id, channel, template_id, status, scheduled_at, created_by |
| `campaign_responses` | id, campaign_id, user_id, sent_at, opened_at, clicked_at, converted_at |
| `segments` | id, name, rule_definition (JSON), created_by |
| `admin_users` | id, name, email, role_id, status |
| `roles_permissions` | id, role_name, module, permission_level |
| `notification_templates` | id, channel, name, content, variables, approval_status |
| `audit_logs` | id, admin_user_id, action, target_entity, before_value, after_value, timestamp |
| `model_registry` | id, version, trained_at, metrics (JSON), status (active/archived) |

---

## 13. API Specification (Representative Endpoints)

| Module | Method | Endpoint | Description |
|---|---|---|---|
| Auth | POST | `/api/v1/auth/otp/request` | Send OTP for login/registration |
| Auth | POST | `/api/v1/auth/otp/verify` | Verify OTP, issue JWT |
| Accounts | GET | `/api/v1/accounts/{user_id}` | Get account summary |
| Transactions | POST | `/api/v1/transactions/transfer` | Initiate fund transfer |
| Loans | GET | `/api/v1/loans/products` | List loan products |
| Loans | POST | `/api/v1/loans/apply` | Submit loan application |
| Events | POST | `/api/v1/events/track` | Log a behavioral event |
| Predictions | GET | `/api/v1/predictions/{user_id}` | Get current NBA recommendation |
| Predictions | POST | `/api/v1/predictions/generate` | Trigger prediction (internal/batch) |
| Campaigns | POST | `/api/v1/admin/campaigns` | Create campaign |
| Campaigns | GET | `/api/v1/admin/campaigns/{id}/report` | Get campaign performance |
| Segments | POST | `/api/v1/admin/segments` | Create customer segment |
| Admin | GET | `/api/v1/admin/customers/{id}/360` | Get full customer 360 view |
| Model | GET | `/api/v1/admin/model/status` | Get current model metrics |
| Model | POST | `/api/v1/admin/model/retrain` | Trigger retraining job |
| Audit | GET | `/api/v1/admin/audit-logs` | Fetch audit trail |

Full OpenAPI/Swagger spec will be auto-generated by FastAPI (`/docs`).

---

## 14. ML / AI Requirements

- **Input features:** demographics (age, salary, credit score), account balance trends, transaction frequency/recency, product ownership, app engagement events (page visits, EMI calculator use, session frequency), past campaign response history
- **Model outputs (multi-output):** recommended product/action, recommended channel, best contact time, suggested offer/discount, acceptance probability (confidence score)
- **Candidate algorithms:** Random Forest, XGBoost, LightGBM, CatBoost (baseline: Logistic Regression)
- **Explainability:** SHAP values surfaced in Admin App per prediction
- **Training pipeline:** scheduled batch retraining (e.g., weekly) + feedback loop from `campaign_responses`
- **Model serving:** REST prediction endpoint, response target < 300ms
- **Experiment tracking:** MLflow (versioning, metrics comparison)
- **Drift monitoring:** statistical drift check (e.g., PSI) on key features, alert in Admin App

---

## 15. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | API p95 latency < 300ms; app cold start < 3s |
| Scalability | Support 1M+ registered users, horizontal scaling of backend/model services |
| Availability | 99.9% uptime target for core banking APIs |
| Security | End-to-end encryption, secure token-based auth, no plaintext PII storage |
| Usability | User App onboarding completable in < 5 minutes |
| Compliance-readiness | Architecture aligned with RBI digital lending guidelines & PCI-DSS principles (not certified in Phase 1) |
| Localization | English + Hindi UI support |
| Auditability | All admin actions and data access logged and traceable |

---

## 16. Security & Compliance

- **Authentication:** JWT access + refresh tokens, MPIN + biometric for User App, mandatory 2FA for Admin App
- **Encryption:** AES-256 at rest, TLS 1.3 in transit
- **PII handling:** field-level encryption/masking for sensitive data (Aadhaar/PAN masked in UI, full value never shown in Admin views except to authorized roles)
- **RBAC:** granular per-module permissions in Admin App
- **Rate limiting & abuse protection:** on all public-facing APIs (login, OTP)
- **Audit trail:** immutable logs for all admin data access/changes
- **Data retention & consent:** explicit consent capture for behavioral tracking, configurable retention policy
- **OWASP Top 10:** input validation, SQL-injection protection via ORM, CSRF/XSS protection on Admin web app

---

## 17. Tech Stack

| Layer | Technology |
|---|---|
| **User App (Mobile)** | React Native (iOS + Android), TypeScript |
| **Admin App (Web)** | Next.js, TypeScript, Tailwind CSS, Shadcn/UI, TanStack Query, Zustand |
| **Backend** | FastAPI (Python 3.11+), Pydantic, SQLAlchemy, Alembic |
| **Database** | PostgreSQL (primary), Redis (cache/session/queue) |
| **Async/Background Jobs** | Celery + Redis broker (campaign sends, retraining jobs) |
| **ML Stack** | scikit-learn, XGBoost, LightGBM, CatBoost, SHAP, Pandas, NumPy |
| **Experiment Tracking** | MLflow |
| **Feature Store (optional, scale-up)** | Feast |
| **Streaming (future scope)** | Apache Kafka |
| **Auth** | JWT, OAuth2 (FastAPI security utils) |
| **Notification Channels** | WhatsApp Business API, Twilio (SMS), SendGrid (Email), Firebase Cloud Messaging (Push) |
| **Containerization** | Docker, Docker Compose |
| **Orchestration (scale)** | Kubernetes (optional) |
| **CI/CD** | GitHub Actions |
| **Cloud** | AWS (EC2/ECS, RDS for Postgres, S3, SageMaker or self-hosted ML serving) or GCP equivalent |
| **Monitoring** | Prometheus + Grafana, Sentry (error tracking) |
| **API Docs** | Swagger/OpenAPI (auto via FastAPI) |
| **Version Control** | Git + GitHub |

---

## 18. Roles & Permissions Matrix (Admin App)

| Module | Super Admin | Marketing Manager | Data Analyst | Relationship Manager | Support Viewer |
|---|---|---|---|---|---|
| Customer 360 | Full | View | View | View | View |
| NBA Dashboard | Full | Full | View | View | View |
| Campaign Manager | Full | Create/Edit | View | — | — |
| Campaign Approval | Approve | Request | — | — | — |
| Model Monitoring | Full | — | Full | — | — |
| Segment Builder | Full | Full | View | — | — |
| Analytics/Reports | Full | Full | Full | View | View |
| User/Role Management | Full | — | — | — | — |
| Audit Logs | Full | — | — | — | — |

---

## 19. Third-Party Integrations

- **WhatsApp Business API** — offer/notification delivery
- **Twilio** — SMS + OTP delivery
- **SendGrid** — transactional & marketing email
- **Firebase Cloud Messaging (FCM)** — mobile push notifications
- **Mock KYC provider** — PAN/Aadhaar format validation, liveness check stub (pluggable for a real vendor like Digio/Signzy later)
- **Payment simulation gateway** — for mock UPI/IMPS/NEFT/RTGS transfers

---

## 20. Assumptions & Constraints

- Phase 1 is a simulated banking environment (no real fund movement); architecture is designed to be production-extendable.
- Behavioral tracking requires explicit user consent captured during onboarding.
- Admin App is internal-only, not exposed to public internet without VPN/IP allow-listing in production.
- Model retraining assumes a minimum volume of labeled feedback data (campaign responses) before it becomes statistically reliable.

---

## 21. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Cold-start problem (new customers, no behavior data yet) | Use demographic/rule-based fallback recommendations until sufficient event history exists |
| Model drift over time | Scheduled drift monitoring + retraining pipeline |
| Over-messaging / customer fatigue | Frequency capping per customer per channel |
| PII/data breach | Encryption, RBAC, audit logging, least-privilege access |
| WhatsApp template rejection (compliance) | Pre-approved template library, approval workflow before send |
| Admin misuse of manual override | Full audit trail on every override/manual campaign action |

---

## 22. Release Plan / Milestones

| Phase | Deliverable | Duration (indicative) |
|---|---|---|
| Phase 1 | Core backend + DB schema + Auth | 2–3 weeks |
| Phase 2 | User App: onboarding, accounts, transfers | 3–4 weeks |
| Phase 3 | Event tracking SDK + Loans/Cards modules | 2–3 weeks |
| Phase 4 | ML pipeline v1 (training + serving + SHAP) | 3 weeks |
| Phase 5 | Admin App: Customer 360, NBA Dashboard | 3 weeks |
| Phase 6 | Campaign Manager + Notification integrations | 2–3 weeks |
| Phase 7 | Analytics, Model Monitoring, Audit Logs | 2 weeks |
| Phase 8 | End-to-end testing, security hardening | 2 weeks |
| Phase 9 | Deployment, monitoring setup, UAT | 1–2 weeks |

---

## 23. Open Questions

- Will KYC eventually integrate with a real vendor (Digio/Signzy/Aadhaar eKYC) or remain simulated long-term?
- Should the User App be React Native (cross-platform) or native iOS/Android for Phase 1?
- What is the expected initial user base size (affects DB/infra sizing decisions)?
- Should WhatsApp/SMS sends be fully automated by the model, or always require Marketing Manager approval initially?

---

## 24. Appendix — Glossary

- **NBA:** Next Best Action
- **RBAC:** Role-Based Access Control
- **SHAP:** SHapley Additive exPlanations (model explainability technique)
- **PSI:** Population Stability Index (drift detection metric)
- **KYC:** Know Your Customer
- **MPIN:** Mobile Banking PIN
