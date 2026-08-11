# Next Best Action (NBA) Engine — Intelligent Banking Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?style=flat&logo=FastAPI&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-14+-000000.svg?style=flat&logo=Next.js&logoColor=white)](https://nextjs.org)
[![React Native](https://img.shields.io/badge/React_Native-Cross_Platform-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://reactnative.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1.svg?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D.svg?style=flat&logo=redis&logoColor=white)](https://redis.io)

An AI/ML-powered banking platform comprising two applications: a customer-facing **User Banking App** (everyday banking journeys + real-time NBA offers) and an internal **Admin Console** (Customer 360, NBA dashboard, segment builder, campaign manager, MLOps monitoring).

---

## 📸 Applications UI Demo

### 1. Customer Banking App (User App)
![User UI Demo](User_UI_Demo.png)

### 2. Internal Admin Console (Admin App)
![Admin UI Demo](Admin_UI_Demo.png)

---

## 📁 Repository Structure

```
nba-engine/
├── backend/        # FastAPI service (Auth, Accounts, Loans, Events, Predictions, Campaigns, RBAC)
├── ml/             # ML training pipeline, model registry, SHAP explainability
├── user-app/       # React Native customer banking app (with Expo Web preview)
├── admin-app/      # Next.js 14 admin console
├── infra/          # docker-compose, CI/CD, IaC
└── docs/           # PRD and architecture docs
```

---

## ⚡ Quick Start (Phase 1 Backend Core)

### 1. Infrastructure via Docker Compose
```bash
docker-compose -f infra/docker-compose.yml up -d
```

### 2. Seed Initial Database Data
```bash
cd backend
python -m app.seed
```

*Seeded Credentials:*
- **Super Admin:** `admin@bankoftomorrow.com` / `Admin@123456`
- **Customer Demo Phone:** `+919876543210` (OTP: `123456`)

### 3. Run Unit Tests
```bash
cd backend
python -m pytest tests
```

### 4. Run API Server Locally
```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```
Interactive OpenAPI Swagger documentation available at: `http://localhost:8000/docs`

---

## 🛡️ License
Copyright © 2026 Rajan. All rights reserved.
