# 🏦 Next Best Action (NBA) Engine — Intelligent Banking Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?style=flat&logo=FastAPI&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF.svg?style=flat&logo=vite&logoColor=white)](https://vitejs.dev)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB.svg?style=flat&logo=python&logoColor=white)](https://www.python.org)
[![XGBoost](https://img.shields.io/badge/XGBoost-Ensemble-FF6F00.svg?style=flat&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io)
[![License](https://img.shields.io/badge/License-Proprietary-0f172a.svg?style=flat)](LICENSE)

> An enterprise-grade, closed-loop AI/ML decision intelligence platform for retail banking. Combines a customer-facing **Digital Banking Portal** (11 core journeys) with an internal **Operations & MLOps Console** (14 governance modules), powered by an **Explainable Next Best Action Recommendation Engine**.

---

## 📸 Applications Overview

| Customer Banking Portal (`user-app`) | Internal Operations Console (`admin-app`) |
| :---: | :---: |
| ![User UI Demo](User_UI_Demo.png) | ![Admin UI Demo](Admin_UI_Demo.png) |
| *Everyday retail banking + live personalized NBA offers* | *Customer 360, prediction queues, campaigns & MLOps* |

---

## 🔄 Closed-Loop Architecture

```mermaid
flowchart TD
    subgraph UserApp["📱 Customer Banking Portal (Port 3030)"]
        A1[Daily Banking Activities] --> A2[Loan EMI Calculator]
        A1 --> A3[FD & Investment Exploration]
        A1 --> A4[Cards & Spend Limit Controls]
        A2 & A3 & A4 -.->|Micro-Events| EV[Real-time Event Stream]
    end

    subgraph Backend["⚡ FastAPI Core & Event Ingestion (Port 8000)"]
        EV --> B1["/api/v1/users/events"]
        B1 --> B2[Event Store & Feature Store]
        B2 --> ML[NBAScoringEngine]
        ML --> P1[Explainable SHAP Scoring]
        P1 --> P2[(Predictions DB)]
    end

    subgraph AdminApp["🖥️ Admin & Governance Console (Port 3002)"]
        P2 --> C1[Customer 360 & Profile]
        P2 --> C2[NBA Predictions Queue]
        C1 & C2 --> C3[Omnichannel Campaign Manager]
        C3 --> C4[WhatsApp / SMS / Email / Push Dispatches]
        P2 --> C5[Model Monitoring & 1-Click Retrain]
    end

    C4 -.->|Personalized Offer Delivery| UserApp
    P2 -.->|Instant Smart Card Pop-up| UserApp
```

---

## 🌟 Key Features

### 👤 1. Customer Banking Portal (`user-app` — 11 Sections)
Full-featured digital retail banking portal built with React 18, Vite, and cohesive design tokens:

1. **Dashboard**: Net worth breakdown, quick transfer shortcuts, transaction feed, and real-time **Next Best Action** card with instant acceptance/dismissal.
2. **Accounts**: Savings, Current, and Term Deposit accounts with balance cards, copyable IBAN/IFSC, and statement filters.
3. **Send Money**: Beneficiary directory, transfer mode selection (IMPS, NEFT, RTGS, UPI), balance validation, and instant e-receipts.
4. **Pay Bills**: Utilities payment hub (Electricity, Water, Gas, Mobile Recharge, Broadband, Credit Cards) with 1-click execution.
5. **Loans**: Active loan ledger, upcoming EMI schedule, and interactive **Loan Eligibility & EMI Calculator** with real-time amortization.
6. **Cards**: Debit and Credit card switcher, virtual card flip with PIN reveal, daily spend limit sliders, international toggles, and instant block/unblock.
7. **Investments & FD**: Portfolio valuation tracker, Mutual Fund SIP holdings, and interactive **Fixed Deposit Calculator** (compounding frequency, tenure, projected yield).
8. **Offers & Rewards**: Reward points wallet, personalized pre-approved offers catalog, and claim triggers.
9. **Transactions**: Searchable, multi-filter ledger (credit/debit, status, date range) with downloadable transaction receipts.
10. **Support**: 24/7 AI Banking Assistant, ticket management, and priority branch contacts.
11. **Profile**: Full e-KYC status badge, contact preferences, biometric security toggles, and active session manager.

---

### 🛡️ 2. Internal Operations Console (`admin-app` — 14 Pages)
High-performance administrative suite for relationship managers, growth teams, and data scientists:

#### **Tier 1: Core Intelligence & Operations**
- **Dashboard**: Executive KPIs (Total Customers, Disbursed Volume, Conversion Rate, System Health), live funnel visualization, and 1-click **Batch ML Re-scoring**.
- **Customer 360**: Searchable retail customer ledger with credit score prime bands, account surplus indicators, and propensity tags.
- **Customer Profile 360**: Complete individual inspection console with 6 tabs (`Overview`, `Accounts & Products`, `Transactions Ledger`, `NBA Predictions`, `Timeline & Events`, `Risk & KYC`) and 1-click **"Predict Next Best Action Now"**.
- **NBA Dashboard**: Real-time prediction queue with confidence score meters, channel dispatch recommendations, and status filters (`ALL`, `PENDING`, `ACCEPTED`, `REJECTED`).

#### **Tier 2: Targeting & Engagement**
- **Segments**: Customer cohort segmentation engine with interactive **Smart Segment Builder** modal (Credit score, liquid balance, and inactivity sliders with real-time audience estimation).
- **Campaigns**: Omnichannel campaign launcher across WhatsApp, SMS, Email, Push, and IVR. Includes delivery funnel tracker and ROI analytics.
- **Templates**: Regulatory-compliant message template builder with dynamic parameter chips (`{{customer_name}}`, `{{offer_amount}}`, etc.) and live simulated device preview.

#### **Tier 3: Analytics & ML Governance**
- **Model Monitoring**: Real-time ML telemetry, SHAP feature importance horizontal bar chart, Kolmogorov-Smirnov drift index check, model registry version rollback history, and **"Trigger Model Retraining"** pipeline.
- **Analytics & Reports**: 5-stage conversion funnel, channel attribution ROI matrix, top products breakdown, and functional **"Export CSV Report"** download.
- **Data Pipeline**: Status tracking for 4 active streams (Finacle CBS, App Behavioral Events, CIBIL Bureau, Campaign feedback webhooks) with **"Sync Now"** manual ingestion.

#### **Tier 4: Enterprise Administration**
- **Notifications**: Operational security alerts, model drift notices, and **"Broadcast Alert"** modal.
- **User Management**: Staff credential directory, role filtering, suspension switches, and **"Invite Administrator"** modal.
- **Roles & Permissions**: Fine-grained RBAC matrix controlling module privileges across 6 enterprise tiers.
- **Audit Logs**: Immutable compliance trail with timestamps, operator IDs, target modules, and source IP tracking.
- **System Settings**: Global bank configurations (Brand name, timezone, currency, session timeout, and maintenance mode toggles).

---

## ⚡ Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & `npm`

### 🚀 1-Click Launch (All Services)
Simply run the master startup script from the root directory:
```bash
start_all.bat
```
This automatically clears zombie ports and spins up all 3 services in separate consoles:
- **Backend API**: [`http://localhost:8000`](http://localhost:8000) (Swagger: [`http://localhost:8000/docs`](http://localhost:8000/docs))
- **User Banking Portal**: [`http://localhost:3030`](http://localhost:3030)
- **Admin Operations Console**: [`http://localhost:3002`](http://localhost:3002)

To cleanly terminate all processes:
```bash
stop_all.bat
```

---

### 🛠️ Manual Step-by-Step Launch

#### 1. Start the Backend API
```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

#### 2. Start the User Portal
```bash
cd user-app
npm install
npm run dev
```

#### 3. Start the Admin Console
```bash
cd admin-app
npm install
npm run dev
```

---

## 🔑 Default Credentials

| Portal | Role | Identifier / Email | Password / OTP |
| :--- | :--- | :--- | :--- |
| **Admin Console** | Super Admin | `admin@nba.com` *(or `admin@bankoftomorrow.com`)* | `Admin@123` *(or `Admin@123456`)* |
| **Customer Portal** | Retail Customer | Phone: `9876543210` *(or `raj.sharma@example.com`)* | OTP: `123456` *(or `demo@nba.com`)* |

---

## 🧠 Machine Learning Engine Details

The **NBA Engine** evaluates customer financial health and behavioral signals through a hybrid XGBoost Ranking & Heuristic Arbitration architecture:

- **Input Signals**:
  - `credit_score`: Bureau credit score (CIBIL / Experian)
  - `total_balance`: Liquid balance across savings and current accounts
  - `event_types`: Micro-events captured within the last 30 days (`HOME_LOAN_CALCULATOR_USED`, `FD_CALCULATOR_USED`, `CREDIT_CARD_LIMIT_VIEWED`, etc.)
  - `spending_patterns`: Frequency and volume of debit transactions
- **Output Signals**:
  - `predicted_action`: Best recommendation (e.g. `Home_Loan`, `Fixed_Deposit_Growth`, `Credit_Card_Upgrade`, `Personal_Loan`)
  - `confidence_score`: Probability of conversion (0.0 to 1.0)
  - `channel`: Optimal delivery channel (`WHATSAPP`, `EMAIL`, `SMS`, `PUSH`)
  - `best_time`: Optimal dispatch window (`Morning_09_12`, `Afternoon_12_15`, `Evening_18_21`)
  - `reasons`: Explainable SHAP feature weights explaining *why* the offer was chosen

---

## 📁 Repository Structure

```
NBA-Engine/
├── admin-app/             # React 18 / Vite Admin Operations Console (Port 3002)
│   ├── src/
│   │   ├── App.jsx        # Complete 14-page Admin Console suite
│   │   ├── api.js         # Axios/Fetch client mapped to FastAPI admin endpoints
│   │   └── index.css      # Design tokens & styling
├── backend/               # FastAPI high-throughput REST API (Port 8000)
│   ├── app/
│   │   ├── api/v1/        # Endpoints (auth, users, admin, campaigns)
│   │   ├── core/          # Database, security, and RBAC middleware
│   │   ├── models/        # SQLAlchemy ORM models
│   │   └── services/      # NBAScoringEngine (XGBoost evaluation & batch scoring)
├── user-app/              # React 18 / Vite Customer Banking App (Port 3030)
│   ├── src/
│   │   ├── App.jsx        # Complete 11-section Digital Banking Portal
│   │   ├── api.js         # API client with automatic behavioral event logging
│   │   └── index.css      # Core design tokens
├── start_all.bat          # Master 1-click startup script
├── stop_all.bat           # Master 1-click shutdown script
├── clean_ports.bat        # Port cleanup utility
└── prd.md                 # Product Requirements Document
```

---

## 🛡️ License
Copyright © 2026 Rajan. All rights reserved. Built for intelligent banking.
