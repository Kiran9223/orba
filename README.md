<p align="center">
  <strong>Orba</strong><br />
  <em>Your financial orbit</em>
</p>

<p align="center">
  Personal finance meets the stock market — with a playful toon UI, smart categorization, and couple mode on the roadmap.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Module%201-Money%20Tracker-brightgreen?style=flat-square" alt="Module 1" />
  <img src="https://img.shields.io/badge/Expo-SDK%2056-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 56" />
  <img src="https://img.shields.io/badge/FastAPI-0.11x-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/TypeScript-React%20Native-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
</p>

---

## What is Orba?

**Orba** is a personal finance app built for real daily use — track spending and income, set budgets, and see where your money goes. The long-term vision adds portfolio tracking, AI stock insights, and **couple mode** for shared financial goals.

Built as a monorepo: a **FastAPI** backend you own, and an **Expo** mobile app for Android and iOS with a distinctive **Crayon World / Soft Gold** dual theme.

| | |
|---|---|
| **Status** | Module 1 (Money Tracker) — feature-complete on device |
| **Users** | Personal project (2 users: you + partner) |
| **Cost model** | Free-tier infra + minimal paid AI when needed |

---

## Highlights

- **Toon design system** — bold outlines, hard shadows, light & dark modes that follow the system
- **Auto-categorization** — keyword rules + HuggingFace zero-shot (optional API key)
- **Secure by default** — Supabase Auth (JWT), tokens in SecureStore, no API keys in the app
- **Budget tracking** — per-category limits with live progress
- **Cashflow trend** — 6-month income vs spending bars on the home screen
- **Monorepo** — one repo, clear separation between API and mobile

---

## Screens & flows (Module 1)

| Area | What you can do |
|------|-----------------|
| **Auth** | Sign up, log in, session persists |
| **Home** | Net cashflow, spent, 6-month trend, budget snapshot |
| **Expenses** | List, filter by category, swipe to delete |
| **Add** | Expense or income, optional category, AI auto-tag |
| **Budget** | Set monthly limits per category |
| **Summary** | Income vs spent, donut breakdown by category |

---

## Architecture

```mermaid
flowchart TB
  subgraph mobile [Mobile - Expo SDK 56]
    App[React Native + TypeScript]
    SecureStore[Expo SecureStore]
  end

  subgraph backend [Backend - FastAPI]
    API[REST API /api/v1]
    AI[AI Router]
  end

  subgraph data [Data & services]
    Supabase[(Supabase PostgreSQL + Auth)]
    Redis[(Upstash Redis)]
    HF[HuggingFace - free]
    Claude[Claude Sonnet - paid]
  end

  App -->|HTTPS + JWT| API
  App --> SecureStore
  API --> Supabase
  API --> Redis
  AI --> HF
  AI --> Claude
```

---

## Repository layout

```
Orba/
├── backend/          # FastAPI, SQLAlchemy, Alembic, AI services
│   ├── app/
│   │   ├── routers/  # auth, expenses, income, budgets, summary, …
│   │   ├── services/
│   │   ├── ai/       # expense categorization
│   │   └── models/
│   ├── alembic/
│   ├── DEPLOY.md     # → see root DEPLOYMENT.md
│   └── .env.example
│
├── mobile/           # Expo React Native app
│   ├── src/
│   │   ├── api/      # axios client + tracker APIs
│   │   ├── components/  # ToonCard, CategoryChip, …
│   │   ├── screens/
│   │   └── theme/
│   ├── ON_DEVICE_GUIDE.md   # physical device & dev build
│   └── .env.example
│
├── ORBA_COMPLETE_PLAN.md    # full product & build plan
├── PROGRESS.md              # daily / task accomplishment log
└── CLAUDE.md                # agent / contributor conventions
```

---

## Tech stack

| Layer | Choices |
|-------|---------|
| **Mobile** | Expo 56, React Native, TypeScript, React Navigation, Victory Native (Skia) |
| **Backend** | FastAPI, SQLAlchemy (async), Alembic, Pydantic |
| **Database** | Supabase (PostgreSQL) |
| **Auth** | Supabase Auth — ES256 JWT verified via JWKS |
| **Cache** | Upstash Redis |
| **AI (free)** | HuggingFace — BART categorization, FinBERT (planned) |
| **AI (paid)** | Anthropic Claude — analysis & chat (later modules) |
| **Deploy** | Railway (backend), EAS / dev builds (mobile) |

---

## Design system

Orba uses a **dual theme** that follows the device light/dark setting.

| Mode | Vibe | Primary | Background |
|------|------|---------|------------|
| **Light** | Crayon World | `#44CC88` | `#FFFBEE` |
| **Dark** | Soft Gold | `#F5C842` | `#0E0F1A` |

Key UI primitives: `ToonCard`, `ToonButton`, `CategoryChip`, `AmountText` — see [mobile/src/theme/index.ts](mobile/src/theme/index.ts).

---

## Getting started

### Prerequisites

- **Python 3.11+**
- **Node.js 20+** (for Expo)
- **Supabase** project (database + auth)
- **Android Studio** (for `expo run:android` dev builds) or SDK 56 Expo Go

### 1. Backend

```bash
cd backend
cp .env.example .env
# Fill in Supabase, DB URLs, optional HUGGINGFACE_API_KEY

python -m venv .venv
# Windows
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\alembic upgrade head
.\.venv\Scripts\uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Health check: [http://localhost:8000/health](http://localhost:8000/health) → `{"status":"ok","app":"Orba"}`

### 2. Mobile

```bash
cd mobile
cp .env.example .env
# Set EXPO_PUBLIC_API_URL to your PC LAN IP (physical device) or use default for emulator

npm install
npx expo start -c
```

**Important:** Play Store Expo Go is often the wrong SDK. Use a **development build** or SDK 56 Expo Go — full steps in [mobile/ON_DEVICE_GUIDE.md](mobile/ON_DEVICE_GUIDE.md).

```bash
# Recommended: install your own dev client once
npx expo run:android
```

### Environment variables

| File | Purpose |
|------|---------|
| [backend/.env.example](backend/.env.example) | Database, Supabase, Redis, AI keys |
| [mobile/.env.example](mobile/.env.example) | `EXPO_PUBLIC_API_URL` |

Never commit `.env` files — they are gitignored.

---

## API overview (Module 1)

| Group | Endpoints |
|-------|-----------|
| **Auth** | `POST /api/v1/auth/signup`, `POST /api/v1/auth/login` |
| **Expenses** | CRUD + `POST /detect-recurring` |
| **Income** | Create, list, delete |
| **Budgets** | Upsert, `GET /status`, delete |
| **Summary** | `GET /monthly`, `GET /cashflow` |
| **Categories** | List defaults + custom |

Interactive docs (when backend is running): [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Roadmap

| Module | Focus | Status |
|--------|--------|--------|
| **1** | Money tracker | Done |
| **2** | Portfolio tracker | Planned |
| **3** | Stock analyzer | Planned |
| **4** | Daily picks | Planned |
| **5** | AI financial chat | Planned |
| **6** | Couple mode | Planned |

Details: [ORBA_COMPLETE_PLAN.md](ORBA_COMPLETE_PLAN.md)

---

## Deployment

Backend production deploy: [DEPLOYMENT.md](DEPLOYMENT.md) (Railway + Android/iPhone + migrations).

---

## Development notes

- **AI routing:** free models first; Claude only for heavy reasoning (cached in Redis).
- **Money:** stored as `Numeric(10,2)` — never floats in the DB.
- **Mobile:** all HTTP via [mobile/src/api/client.ts](mobile/src/api/client.ts); JWT in SecureStore only.
- **Contributing / agents:** see [CLAUDE.md](CLAUDE.md).

---

## License

Application code: personal project — see repository owner for terms.

Mobile tooling includes third-party licenses (e.g. Expo MIT in [mobile/LICENSE](mobile/LICENSE)).

---

<p align="center">
  <sub>Built with care for a small orbit — two users, one shared financial journey.</sub>
</p>
