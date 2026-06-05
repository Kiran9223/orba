# Orba — Complete App Plan

> **Your financial orbit** — A personal finance + stock market app with couple mode.
> Built for 2 personal users (Android + iOS). AI-powered, minimal cost.

---

## Table of Contents

1. [App Overview](#app-overview)
2. [Design System](#design-system)
3. [Architecture](#architecture)
4. [Tech Stack](#tech-stack)
5. [Cost Strategy](#cost-strategy)
6. [AI Routing Strategy](#ai-routing-strategy)
7. [Feature List](#feature-list)
8. [Build Plan](#build-plan)
9. [Database Schema](#database-schema)
10. [API Endpoints](#api-endpoints)
11. [Design Decisions Log](#design-decisions-log)
12. [Design Decisions v2 (Production-Ready Defaults)](#design-decisions-v2-production-ready-defaults)
13. [Public Launch Readiness (Play Store + Future iOS)](#public-launch-readiness-play-store--future-ios)
14. [Current Status](#current-status)
15. [Next Immediate Steps](#next-immediate-steps)

---

## App Overview

**Name:** Orba  
**Tagline:** Your financial orbit  
**Platform:** React Native (Expo) — Android (primary) + iOS (partner)  
**Users:** 2 personal users (you + partner)  
**Deployment:** Railway (backend) + Supabase (database + auth)  

### What Orba does
- Track daily expenses and income
- Monitor stock portfolio and net worth
- AI-powered stock analysis and daily picks
- Financial Q&A chat assistant
- Couple mode — shared goals, expenses, and financial health

---

## Design System

### Dual Theme

#### ☀️ Light Mode — Crayon World
| Token | Value | Usage |
|---|---|---|
| Background | `#FFFBEE` | Screen background |
| Card | `#FFFFFF` | Card backgrounds |
| Outline | `#1A1A1A` | Toon borders + shadows |
| Shadow | `4px 4px 0 #1A1A1A` | Hard toon shadow |
| Primary | `#44CC88` | Actions, income, positive |
| Highlight | `#FFD966` | Tags, badges |
| Expense | `#EE3333` | Expense amounts, danger |
| Warning | `#FF9900` | Budget warnings |
| AI / Couple | `#7C6FF7` | AI features, couple mode |

#### 🌙 Dark Mode — Soft Gold
| Token | Value | Usage |
|---|---|---|
| Background | `#0E0F1A` | Screen background |
| Surface | `#16172A` | Secondary surfaces |
| Card | `#1E2035` | Card backgrounds |
| Outline | `#F5C842` | Toon borders on key cards |
| Border soft | `#2A2D4A` | Subtle borders |
| Shadow | `3px 3px 0 #AA880055` | Soft toon shadow |
| Primary | `#F5C842` | Actions, income, positive |
| Expense | `#FF6B6B` | Expense amounts, danger |
| Warning | `#FFB830` | Budget warnings |
| AI / Couple | `#A78BFA` | AI features, couple mode |
| Highlight | `#3FEFCF` | Data highlights |
| Text | `#F0F0F5` | Primary text |
| Muted | `#6B6E88` | Secondary text |

### Toon Card Rules (both modes)
- **Key cards:** 2px solid border in primary color + toon shadow
- **Soft cards:** 1.5px border in `borderSoft`, no shadow
- **Border radius:** 16–18px on cards, 999px on pills/buttons
- **Font weights:** 900 for numbers, 800 for labels, 600 for secondary
- **Mode switching:** `useColorScheme()` hook — automatic, no manual toggle

### Reusable Components
| Component | Purpose |
|---|---|
| `ToonCard` | Card with toon border + shadow, accent color prop |
| `ToonButton` | Full toon style button with loading state |
| `ToonBadge` | Pill badge with color tinting |
| `CategoryIcon` | Emoji icon in colored toon box |
| `MonthSelector` | ← Month Year → navigator |
| `AmountText` | Colored amount with +/- prefix |

---

## Architecture

```
Mobile App (React Native)
        │
        │ HTTPS / REST
        ▼
FastAPI Backend (Railway)
        │
   ┌────┴────────────────────┐
   │                         │
   ▼                         ▼
AI Router              PostgreSQL
   │                   (Supabase)
   ├── HuggingFace           │
   │   (Free)           Redis Cache
   └── Claude Sonnet    (Upstash)
       (Paid, cached)
        │
   Data Sources
   ├── Polygon.io (quotes)
   ├── yfinance (fundamentals)
   └── FRED API (macro)
```

### Key Architecture Decisions
- **No API keys on mobile** — all keys live on the backend server
- **JWT via Supabase Auth** — ES256 algorithm, verified with JWKS endpoint
- **Redis caching** — stock quotes (15s TTL), AI responses (4h TTL), categorization (7d TTL)
- **Two DB URLs** — `asyncpg` for FastAPI runtime, `psycopg2` for Alembic migrations
- **WebSocket** — real-time couple mode sync (Module 6)

---

## Tech Stack

### Backend
| Layer | Technology |
|---|---|
| Framework | FastAPI (Python 3.11) |
| ORM | SQLAlchemy (async) |
| Migrations | Alembic |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (ES256 JWT) |
| Cache | Upstash Redis |
| AI (free) | HuggingFace Inference API |
| AI (paid) | Anthropic Claude Sonnet |
| Stock data | Polygon.io + yfinance + FRED |
| Deployment | Railway |

### Mobile
| Layer | Technology |
|---|---|
| Framework | React Native (Expo SDK 56) |
| Language | TypeScript |
| Navigation | React Navigation (Stack + Bottom Tabs) |
| Charts | Victory Native (Skia) |
| Gestures | React Native Reanimated 4 |
| HTTP | Axios |
| Auth storage | Expo SecureStore |
| Theme | Custom `useTheme()` hook |

### Monorepo Structure
```
orba/
├── backend/
│   ├── app/
│   │   ├── routers/       # one file per feature
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── schemas/       # Pydantic request/response
│   │   ├── services/      # business logic
│   │   ├── ai/            # model router + HF + Claude
│   │   └── core/          # database, auth, supabase
│   ├── alembic/           # migrations
│   ├── main.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── mobile/
│   ├── src/
│   │   ├── api/           # client.ts, auth.ts, tracker.ts
│   │   ├── components/    # ToonCard, ToonButton, etc.
│   │   ├── navigation/    # Auth, Tracker, Root navigators
│   │   ├── screens/       # auth/ and tracker/ screens
│   │   ├── store/         # authStore.tsx
│   │   └── theme/         # index.ts (dual theme)
│   ├── App.tsx
│   └── .env
├── CLAUDE.md
└── README.md
```

---

## Cost Strategy

| Service | Free Tier | Cost |
|---|---|---|
| Railway | $5 credit/mo | Free |
| Supabase | 500MB DB, 50k MAU | Free |
| Upstash Redis | 10k commands/day | Free |
| Polygon.io | Delayed quotes + 2y history | Free |
| yfinance | Unlimited (unofficial) | Free |
| FRED API | Unlimited (official) | Free |
| HuggingFace Inference | Rate limited | Free |
| Claude API | Pay per token | ~$1–3/mo |
| **Total** | | **~$1–3/mo** |

---

## AI Routing Strategy

### Free — HuggingFace
| Task | Model | Notes |
|---|---|---|
| Expense categorization | `facebook/bart-large-mnli` | Zero-shot classification |
| News sentiment | `ProsusAI/finbert` | Finance-specific BERT |
| News summarization | `facebook/bart-large-cnn` | Best open-source summarizer |

### Free — Rule-based algorithms
| Task | Approach |
|---|---|
| Stock screener scoring | P/E, momentum, volume math |
| Compatibility score | Savings rate delta, spending overlap |
| Health score | Debt ratio, savings %, net worth trend |

### Paid — Claude Sonnet (always Redis-cached first)
| Task | Cache TTL | Frequency |
|---|---|---|
| Deep stock analysis | 4 hours | On demand |
| Daily picks rationale | 24 hours | Once/day |
| Financial Q&A chat | None | On demand (max 10/day/user) |
| Money date agenda | 30 days | Once/month |

### Cost guardrails
- Daily per-user Claude call limit: 10 calls/day
- All Claude responses cached in Redis
- Monthly spend cap via Anthropic API budget settings
- Pre-screen with FinBERT before escalating to Claude

---

## Feature List

### Module 1 — Money Tracker
1. Add / edit / delete expenses
2. Expense categories (auto + manual)
3. Monthly spending summary
4. Spending breakdown chart (donut)
5. Budget limits per category
6. Income tracking
7. Net cash flow (income - expenses)
8. Recurring expense detection

### Module 2 — Portfolio Tracker
9. Add / remove holdings
10. Real-time portfolio value (Polygon.io)
11. P&L per holding + total
12. Allocation breakdown (pie chart)
13. Portfolio performance over time
14. Net worth dashboard (portfolio + cash)
15. DCA log (buy history)

### Module 3 — Stock Analyzer
16. Stock search + quote
17. Price chart (1D / 1W / 1M / 1Y)
18. Key fundamentals (P/E, EPS, market cap)
19. News sentiment (FinBERT — free)
20. Claude deep analysis (on demand — paid)
21. Watchlist

### Module 4 — Daily Picks
22. Rule-based screener (P/E, momentum)
23. Top 5 picks of the day
24. Claude rationale per pick (paid, cached daily)
25. Picks history log
26. Pick accuracy tracking

### Module 5 — AI Financial Chat
27. Claude Q&A with portfolio context
28. Chat history per session
29. Suggested questions
30. Streaming responses

### Module 6 — Couple Mode
31. Partner invite + linking (invite code)
32. Shared net worth view
33. Split expense tracking
34. Shared savings goals
35. Financial compatibility score (algorithm)
36. Financial health score for the pair (algorithm)
37. Money date planner (Claude — paid, monthly)
38. Shared milestones + celebrations
39. Spending guardrails (threshold alerts)

### Module 7 — Auth + Infra
40. Sign up / login (Supabase Auth)
41. JWT session management (ES256)
42. User profile + settings
43. Railway deployment + CI/CD
44. Redis caching layer

---

## Build Plan

### Module 1 — Money Tracker

| Step | Task | Status |
|---|---|---|
| 1 | Project scaffold + auth | ✅ Complete |
| 2 | Database schema (5 tables + seed) | ✅ Complete |
| 3 | Expense / Income / Budget CRUD API | ✅ Complete |
| 4 | Auto-categorization (BART + Redis) | ✅ Complete |
| 5 | Summary + cashflow API | ✅ Complete |
| 6 | Mobile UI (all 5 screens) | ✅ Complete |
| 7 | Railway deployment | ⬜ Pending (see [backend/DEPLOY.md](backend/DEPLOY.md)) |

### Module 2 — Portfolio Tracker
| Step | Task | Status |
|---|---|---|
| 1 | Holdings schema + migrations | ✅ Complete (`0004`) |
| 2 | Polygon.io integration (real-time quotes) | ✅ Complete (yfinance fallback) |
| 3 | Portfolio CRUD API + P&L calculations | ✅ Complete |
| 4 | Net worth aggregation endpoint | ✅ Complete |
| 5 | Mobile UI (holdings list + chart + net worth) | ✅ Complete |

### Module 3 — Stock Analyzer
| Step | Task | Status |
|---|---|---|
| 1 | Stock search + quote endpoint (Polygon) | ✅ Complete |
| 2 | Fundamentals endpoint (yfinance) | ✅ Complete |
| 3 | News sentiment (FinBERT + HuggingFace) | ✅ Complete |
| 4 | Claude deep analysis endpoint (cached 4h) | ✅ Complete (needs ANTHROPIC_API_KEY) |
| 5 | Watchlist CRUD | ✅ Complete (`0005`) |
| 6 | Mobile UI (search + chart + analysis) | ✅ Complete |

### Module 4 — Daily Picks
| Step | Task | Status |
|---|---|---|
| 1 | Rule-based screener (yfinance data) | ✅ Complete |
| 2 | Claude rationale generator (cached daily) | ✅ Complete (needs ANTHROPIC_API_KEY; rule fallback) |
| 3 | Picks history + accuracy tracking | ✅ Complete |
| 4 | Mobile UI (picks list + rationale) | ✅ Complete |

### Module 5 — AI Financial Chat
| Step | Task | Status |
|---|---|---|
| 1 | Claude chat endpoint with portfolio context | ✅ Complete |
| 2 | Streaming response (NDJSON) | ✅ Complete (optional; mobile uses full response) |
| 3 | Chat history storage | ✅ Complete (`0008` sessions + messages) |
| 4 | Mobile UI (chat interface + suggested questions) | ✅ Complete |

### Module 6 — Couple Mode
| Step | Task | Status |
|---|---|---|
| 1 | Couples table + invite code system | ✅ Complete |
| 2 | Shared net worth + shared expenses API | ✅ Complete |
| 3 | Savings goals CRUD | ✅ Complete |
| 4 | Compatibility + health score algorithms | ✅ Complete (rule-based) |
| 5 | Money date planner (Claude, monthly cache) | ✅ Complete |
| 6 | Milestones + guardrails | ✅ Complete |
| 7 | WebSocket real-time sync | ✅ Complete |
| 8 | Mobile UI (couple screen + share toggle) | ✅ Complete |

### Module 7 — Deployment
| Step | Task | Status |
|---|---|---|
| 1 | Dockerfile for FastAPI backend | ⬜ Pending |
| 2 | Railway project setup + env vars | ⬜ Pending |
| 3 | GitHub Actions CI/CD (auto-deploy on push) | ⬜ Pending |
| 4 | Update mobile API URL to Railway domain | ⬜ Pending |
| 5 | Expo build for Android APK | ⬜ Pending |
| 6 | iOS build for partner (requires Apple dev account or TestFlight) | ⬜ Pending |

---

## Database Schema

### users
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | Supabase auth UUID |
| email | String unique | |
| full_name | String | |
| avatar_url | String nullable | |
| created_at | Timestamp | |
| updated_at | Timestamp | |

### categories
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK nullable | null = system default |
| name | String | |
| icon | String | icon name |
| color | String | hex color |
| is_default | Boolean | |

### expenses
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK | |
| category_id | UUID FK nullable | SET NULL on delete |
| amount | Numeric(10,2) | Never float |
| description | String | |
| note | String nullable | |
| date | Date | |
| is_recurring | Boolean | |
| recurrence_pattern | String nullable | monthly/weekly |
| ai_categorized | Boolean | true if BART assigned |
| created_at | Timestamp | |
| updated_at | Timestamp | |

### income
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK | |
| amount | Numeric(10,2) | |
| source | String | Salary, Freelance etc. |
| date | Date | |
| is_recurring | Boolean | |
| recurrence_pattern | String nullable | |
| created_at | Timestamp | |

### budgets
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK | |
| category_id | UUID FK | |
| amount_limit | Numeric(10,2) | |
| period | String | monthly/weekly |
| created_at | Timestamp | |
| updated_at | Timestamp | |

### holdings
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK | |
| symbol | String(16) | Uppercase ticker |
| company_name | String nullable | Display name |
| quantity | Numeric(18,6) | Supports fractional shares |
| average_cost | Numeric(12,4) | Per-share cost basis |
| currency_code | String(3) | Default USD |
| deleted_at | Timestamp nullable | Soft delete |
| created_at / updated_at | Timestamp | |

### holding_transactions (DCA log)
| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK | |
| holding_id | UUID FK | |
| symbol | String(16) | |
| side | String | buy / sell |
| quantity | Numeric(18,6) | |
| price_per_share | Numeric(12,4) | |
| total_amount | Numeric(12,2) | |
| traded_at | Date | |
| note | String nullable | |
| created_at | Timestamp | |

### Default categories (seeded)
| Name | Icon | Color |
|---|---|---|
| Groceries | shopping-cart | `#44CC88` |
| Dining | tools-kitchen-2 | `#FFB830` |
| Transport | car | `#FFB830` |
| Entertainment | device-gamepad | `#A78BFA` |
| Health | heartbeat | `#FF6B6B` |
| Shopping | shirt | `#A78BFA` |
| Utilities | bolt | `#3FEFCF` |
| Travel | plane | `#3FEFCF` |
| Education | book | `#44CC88` |
| Other | dots-circle | `#6B6E88` |

---

## API Endpoints

### Auth (`/api/v1/auth`)
| Method | Path | Description |
|---|---|---|
| POST | `/signup` | Create account |
| POST | `/login` | Login, returns JWT |

### Expenses (`/api/v1/expenses`)
| Method | Path | Description |
|---|---|---|
| POST | `/` | Create expense (auto-categorizes if no category_id) |
| GET | `/` | List by month/year/category |
| PUT | `/{id}` | Update expense |
| DELETE | `/{id}` | Delete expense |
| POST | `/detect-recurring` | Flag recurring expenses |

### Income (`/api/v1/income`)
| Method | Path | Description |
|---|---|---|
| POST | `/` | Create income entry |
| GET | `/` | List by month/year |
| DELETE | `/{id}` | Delete income |

### Budgets (`/api/v1/budgets`)
| Method | Path | Description |
|---|---|---|
| POST | `/` | Create/upsert budget |
| GET | `/status` | Budget status with % used |
| DELETE | `/{id}` | Delete budget |

### Summary (`/api/v1/summary`)
| Method | Path | Description |
|---|---|---|
| GET | `/monthly` | Total spent, income, cashflow, by category |
| GET | `/cashflow` | Last N months trend |

### Categories (`/api/v1/categories`)
| Method | Path | Description |
|---|---|---|
| GET | `/` | System defaults + user custom |
| POST | `/` | Create custom category |
| DELETE | `/{id}` | Delete custom category |

### Portfolio (`/api/v1/portfolio`)
| Method | Path | Description |
|---|---|---|
| POST | `/holdings` | Open position (initial buy) |
| GET | `/holdings` | List with quotes + unrealized P&L |
| DELETE | `/holdings/{id}` | Soft-delete position |
| POST | `/holdings/{id}/transactions` | Buy or sell (DCA log) |
| GET | `/holdings/{id}/transactions` | Transaction history |
| GET | `/summary` | Totals + allocation % |
| GET | `/net-worth` | Portfolio + cash estimate |
| GET | `/performance?months=6` | Month-end portfolio value & cost basis trend |

### Market (`/api/v1/market`)
| Method | Path | Description |
|---|---|---|
| GET | `/quote/{symbol}` | Single quote (cached) |
| GET | `/quotes?symbols=` | Batch quotes |

---

## Design Decisions Log

| Decision | Choice | Reason |
|---|---|---|
| App name | Orba | Unique, no trademark conflicts, "orbit your money" |
| Platform | React Native (Expo) | Single codebase for Android + iOS |
| Light theme | Crayon World | Warm cream + bold black outlines, playful + readable |
| Dark theme | Soft Gold | `#F5C842` — premium, warm, easier on eyes than lime |
| Toon style | Bold outlines + hard shadows | Distinctive, fun, nobody else in finance does this |
| Backend | FastAPI | Python for easy AI/data libs, fast, async |
| Database | Supabase | Free PostgreSQL + Auth built in, no setup overhead |
| Auth | Supabase Auth (ES256 JWT) | New Supabase keys use ES256 not HS256 — verified via JWKS |
| JWT verification | JWKS endpoint | Supabase new key format requires public key verification |
| Async/sync DB | Two DATABASE_URLs | `asyncpg` for FastAPI runtime, `psycopg2` for Alembic only |
| Money types | `Numeric(10,2)` | Float causes rounding errors in financial calculations |
| Categorization | HuggingFace BART | Free, zero-shot, no training data needed |
| Cache | Upstash Redis | Serverless, free tier, perfect for personal scale |
| Push notifications | Removed | APNs requires $99/yr Apple dev account — not worth it |
| Couple linking | Invite code | Simple Splitwise-style pairing, no complexity |
| Deployment | Railway | Free tier covers personal use, easy Docker deploy |
| AI routing | 80% free / 20% Claude | Minimize API cost, Claude only for reasoning-heavy tasks |
| Gradle | 8.13 | Compatible with Java 22 (system Java) |
| compileSdk | 36 | Required by androidx.core:core:1.17.0 |
| Kotlin | 2.1.20 | Minimum required by Expo SDK 56 autolinking |

---

## Design Decisions v2 (Production-Ready Defaults)

### 1. Authentication and Session Authority
- Supabase is the single token authority.
- Mobile stores Supabase `access_token` and `refresh_token` in SecureStore.
- Backend verifies Supabase JWTs via JWKS and does not mint its own JWT.
- Session lifecycle:
  - Access token expiry handled by refresh flow on mobile.
  - Refresh failure triggers forced logout and re-auth.
  - Logout revokes local session and clears SecureStore tokens.

### 2. Market Data Provider Policy
- Primary provider: Polygon.
- Fallback provider: yfinance (only when Polygon is unavailable or times out).
- Every market-data response includes:
  - `data_source` (`polygon` or `yfinance`)
  - `is_delayed` (boolean)
  - `as_of` (timestamp)
- UI shows a "Delayed data" badge whenever `is_delayed=true`.
- Cache policy:
  - Quotes: 15-30s TTL
  - Fundamentals: longer TTL (for example, 1h-24h depending on endpoint)

### 3. Schema Extensibility Guardrails
- Add `currency_code` (default `USD`) for money-related tables.
- Add `timezone` to user profile/settings.
- Add soft delete (`deleted_at`) for user-editable entities.
- Add/ensure constraints and indexes:
  - Unique: `(user_id, category_id, period)` on budgets
  - Index: `(user_id, date)` on expenses/income
  - Index: `(user_id, created_at)` where timeline/history is queried
- Keep all money fields as `Numeric(10,2)` (or larger where required).

### 4. Couple Mode Data Boundaries
- Data model includes:
  - `owner_user_id` for ownership
  - `visibility_scope` enum: `private | shared`
  - `couple_id` only for shared records
- Access rules:
  - Private: visible only to owner
  - Shared: visible to both linked partners
- Unlink behavior:
  - Future sharing stops immediately.
  - Historical shared records remain read-only by default.
  - Optional joint-confirm deletion flow can be added later.

### 5. Reliability and API Standards
- Write endpoints that may be retried from mobile support idempotency keys.
- External API resilience:
  - Timeout: 3-5s
  - Retries: max 2 with exponential backoff
- Observability baseline:
  - Structured logs with `request_id`, `user_id`, `endpoint`, `latency_ms`, `cache_hit`
  - Track error rates and p95 latency per endpoint
- Non-AI endpoint target: p95 latency under 500ms under expected load.

### 6. Delivery Order (Locked)
1. Finalize auth/session + provider + schema decisions in docs.
2. Complete Module 1 mobile verification and deploy backend.
3. Implement market-data adapter abstraction before Module 2.
4. Build Modules 2-5 on adapter and reliability standards.
5. Build Couple Mode (Module 6) after core single-user flows are stable.

---

## Public Launch Readiness (Play Store + Future iOS)

### Security and Data Protection
- Enforce strict row-level access boundaries for every user-owned resource.
- Add API rate limiting per user/IP and abuse detection logging.
- Encrypt sensitive secrets at rest and rotate keys on a defined schedule.
- Add audit logging for auth events and critical account changes.

### Compliance and Legal
- Replace or validate any data source not licensed for commercial/public app usage.
- Publish Privacy Policy and Terms of Service before release.
- Add clear "not financial advice" disclaimer in onboarding and settings.
- Verify regional compliance needs (for example GDPR/CCPA depending on users).

### Reliability and Operations
- Add uptime/error monitoring with alerting (backend, DB, cache, third-party APIs).
- Implement backup and restore runbook for PostgreSQL and key Redis data.
- Define SLOs and incident-response checklist for production support.
- Add staged rollout + rollback plan for mobile app releases.

### Cost and Scale Controls
- Keep AI hard limits (per-user/day and global/monthly budget caps).
- Cache aggressively for expensive AI and market-data endpoints.
- Add usage dashboards for active users, API calls, token spend, and cache hit rate.
- Load test key APIs before opening public signups.

### Product Readiness
- Add onboarding states for new users without portfolio or transaction history.
- Improve empty/error states for market API outages or delayed data.
- Add account deletion/export flow and data retention policy.
- Prepare app store assets: screenshots, feature graphic, and release notes.

---

## Current Status

```
Module 1 — Money Tracker
  ✅ Backend — 100% complete, audited, running
  ✅ Supabase — connected, migrations run, tables created
  ✅ Auth — signup/login working, ES256 JWT verified
  ✅ Categories — 10 defaults seeded, GET returning correctly
  ✅ Mobile UI — 5 screens wired to API (auth, dashboard, expenses, budget, summary)
     - API contract aligned (budget status + summary fields)
     - Network errors, logout, month navigation, screen refresh on focus
  ⬜ Railway deployment — follow backend/DEPLOY.md, then set EXPO_PUBLIC_API_URL

Modules 2–7 — Not started
```

---

## Next Immediate Steps

1. Copy `mobile/.env.example` → `mobile/.env` with your PC LAN IP (or Railway URL)
2. Test full flow: login → dashboard → add expense → budget → summary
3. Deploy backend to Railway ([backend/DEPLOY.md](backend/DEPLOY.md))
4. Start Module 2 — Portfolio Tracker

---

*Last updated: June 2026*
*Built with Claude Code in Antigravity IDE*
