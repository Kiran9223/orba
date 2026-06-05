# Orba — Daily Progress Log

Track what we ship each day. Update this at the end of a session (or start of the next one).

**How to use**

1. Add a new `## YYYY-MM-DD` section at the **top** of [Daily log](#daily-log) (newest first).
2. Check off module steps in [Module checklist](#module-checklist) when they are truly done.
3. Note blockers under **Blocked** so we do not lose context.

**Related docs:** [ORBA_COMPLETE_PLAN.md](ORBA_COMPLETE_PLAN.md) · [README.md](README.md) · [backend/DEPLOY.md](backend/DEPLOY.md) · [mobile/ON_DEVICE_GUIDE.md](mobile/ON_DEVICE_GUIDE.md)

---

## Progress snapshot (as of 2026-06-01)

Orba is a **financial wellness** app: **Pulse · Spend · (+) · Wealth · You**. Modules **1–4** are feature-complete on device over a local backend.

| Area | Status |
|------|--------|
| **Module 1** — Money tracker | ✅ Backend + mobile verified on device |
| **Module 2** — Portfolio | ✅ Quotes, P&L, allocation, performance, buy/sell, closed history |
| **Module 3** — Stock analyzer | ✅ Search, chart, fundamentals, sentiment, watchlist, deep analysis |
| **Module 4** — Daily picks | ✅ Screener, per-day snapshots, why summary, 30-day history |
| **Module 5** — Financial chat | ✅ Claude + portfolio/spend context, sessions, 10/day limit |
| **UI** — Wellness revamp (Option C) | ✅ Grow: analyzer, picks, chat on Pulse |
| **Deploy** — Railway + prod API URL | ⬜ Deferred (by choice) |
| **Module 6** — Couple mode | ✅ Core done (link, shared NW, scores, shared expenses) |

### App map (what works today)

| Tab / area | Features |
|------------|----------|
| **Pulse** | Net worth hero, quick actions, month flow, cashflow chart, **Grow** → Stock analyzer, **Daily picks** |
| **Spend** | Expenses by month, categories, swipe delete |
| **+** | Add expense or income |
| **Wealth** | Net worth, allocation donut, 6‑month performance, holdings, add holding, closed positions |
| **You** | Profile, theme (auto/light/dark), couple teaser, logout |
| **Stacks** | Summary, Plan, holdings, **Analyzer**, **Daily picks**, **Financial chat**, **Couple mode** |
| **You** | Couple mode (invite, shared net worth, scores) |

### Backend highlights

- Auth: Supabase JWT (JWKS)
- **Module 1:** expenses, income, budgets, summary, cashflow, AI categorize (HF + keywords + Redis)
- **Module 2:** holdings, trades, summary, net worth, performance, closed holdings, market quotes
- **Module 3:** `/analyzer/*` — search, chart, fundamentals, sentiment, deep analysis, watchlist
- **Module 4:** `/picks/today`, `/picks/history`, `/picks/date/{date}` — daily batches in Postgres
- **Module 5:** `/chat/*` — financial Q&A with user context
- **Module 6:** `/couple/*` — full couple mode (linking, shared views, goals, money date, milestones, guardrails, WS sync)
- Market data: Polygon → yfinance; Redis caches (quotes, analysis, picks rationale)

### Run locally

```text
backend:  uvicorn main:app --reload --host 0.0.0.0 --port 8000
mobile:   npx expo start  (EXPO_PUBLIC_API_URL = PC LAN IP on phone)
migrate:  alembic upgrade head   (through 0010)
```

Optional `backend/.env`: `POLYGON_API_KEY`, `UPSTASH_REDIS_URL`, `HUGGINGFACE_API_KEY`, `ANTHROPIC_API_KEY`

---

## Module checklist

| Module | Focus | Status |
|--------|--------|--------|
| **1** | Money tracker (backend + mobile) | ✅ Done — device-tested |
| **2** | Portfolio tracker | ✅ Done — device-tested |
| **3** | Stock analyzer | ✅ Done (local) |
| **4** | Daily picks | ✅ Done (local) |
| **5** | AI financial chat | ✅ Done (local) |
| **6** | Couple mode | ✅ Core done (local) |
| **7** | Deployment & CI | ⬜ Railway pending |

### Module 1 — detail

| Step | Task | Status |
|------|------|--------|
| 1 | Scaffold + auth | ✅ |
| 2 | DB schema + seed | ✅ |
| 3 | Expense / income / budget APIs | ✅ |
| 4 | Auto-categorization (BART + keywords + Redis) | ✅ |
| 5 | Summary + cashflow APIs | ✅ |
| 6 | Mobile UI (5 core flows) | ✅ |
| 7 | Railway deployment | ⬜ |

### Module 2 — detail

| Step | Task | Status |
|------|------|--------|
| 1 | Migration `0004` — holdings + holding_transactions | ✅ |
| 2 | Market data adapter (Polygon → yfinance) | ✅ |
| 3 | Portfolio CRUD + P&L | ✅ |
| 4 | Net worth (portfolio + cash estimate) | ✅ |
| 5 | Mobile Wealth UI (list, charts, net worth) | ✅ |
| 6 | Allocation pie chart | ✅ |
| 7 | Performance over time (6 months) | ✅ |
| 8 | Buy / sell + trade history | ✅ |
| 9 | Closed positions + read-only history | ✅ |
| 10 | Redis quote + historical cache | ✅ |

### Module 3 — detail

| Step | Task | Status |
|------|------|--------|
| 1 | Migration `0005` — watchlist | ✅ |
| 2 | Search, quote, chart, fundamentals APIs | ✅ |
| 3 | FinBERT sentiment (HF) + news title fix | ✅ |
| 4 | Claude deep analysis (4h Redis cache) | ✅ |
| 5 | Mobile analyzer + stock detail UI | ✅ |
| 6 | Polish: search debounce, 1Y chart, ETF fundamentals, markdown analysis | ✅ |

### Module 4 — detail

| Step | Task | Status |
|------|------|--------|
| 1 | Migration `0006` — daily_pick_batches + daily_picks | ✅ |
| 2 | Rule screener (P/E, momentum, volume, 52w) | ✅ |
| 3 | Claude rationales (24h Redis) + rule fallback | ✅ |
| 4 | Mobile Daily picks screen + Pulse card | ✅ |
| 5 | Migration `0007` — `why_summary` per pick | ✅ |
| 6 | Saved-by-day UX + 30-day history + `/picks/date/{date}` | ✅ |

### Module 5 — detail

| Step | Task | Status |
|------|------|--------|
| 1 | Migration `0008` — chat_sessions + chat_messages | ✅ |
| 2 | Portfolio + spending context for Claude | ✅ |
| 3 | Send message API + 10/day Redis limit | ✅ |
| 4 | NDJSON stream endpoint (optional) | ✅ |
| 5 | Mobile chat UI + suggested questions | ✅ |

---

## Daily log

<!-- Newest day at top -->

### 2026-06-01 — Module 6: Couple mode (core)

**Done**

- [x] Migrations `0009` couples + `0010` expense visibility
- [x] Invite / join / unlink APIs
- [x] Shared net worth, compatibility & health scores, shared expenses
- [x] Mobile Couple mode screen (You tab)
- [x] Share with partner toggle on add expense

**Later**

- [x] Shared savings goals CRUD (`0012`, `/couple/savings-goals`)
- [x] Money date planner (`0013`, Claude + 30d Redis cache, `/couple/money-date`)
- [x] Milestones + guardrails (`0014`, `/couple/milestones`, `/couple/guardrails`)
- [x] WebSocket couple sync (`/couple/ws`, live refresh on partner actions)

---

### 2026-06-01 — Module 5: Financial chat

**Done**

- [x] Migration `0008` — `chat_sessions` + `chat_messages`
- [x] Context: monthly spend, net worth, portfolio, holdings
- [x] APIs: sessions, messages, send (Claude), usage, suggested questions, NDJSON stream
- [x] Rate limit: 10 Claude calls/user/day (Redis)
- [x] Mobile: Pulse → Financial chat, bubbles, suggested chips, New chat

**Next**

- [ ] `alembic upgrade head` (0008)
- [ ] `ANTHROPIC_API_KEY` required for chat

---

### 2026-06-01 — Daily picks polish + progress sync

**Done**

- [x] **Why this pick** — short screener summary on every card (`why_summary`, migration `0007`)
- [x] **Saved by day** — copy + badges; 30-day history; `GET /picks/date/{pick_date}`
- [x] Confirmed: one immutable batch per UTC day in Postgres (price, rationale, returns)
- [x] `PROGRESS.md` updated for Modules 1–4

**Next**

- [ ] Module 5 — AI financial chat
- [ ] Railway deploy when ready

---

### 2026-06-02 — Module 4: Daily picks (initial)

**Done**

- [x] Migration `0006` — `daily_pick_batches` + `daily_picks`
- [x] Rule screener on 40-ticker universe
- [x] APIs: `GET /picks/today`, `GET /picks/history`
- [x] Claude rationales (24h Redis cache) + rule fallback
- [x] Mobile: Pulse → Daily picks → stock detail

---

### 2026-06-02 — Module 3: Stock analyzer

**Done**

- [x] Migration `0005` — `watchlist_items`
- [x] APIs: `/analyzer/search`, chart, fundamentals, sentiment, analyze, watchlist
- [x] FinBERT news sentiment (HF); Claude deep analysis (4h Redis cache)
- [x] Mobile: search, watchlist, stock detail (1D/1W/1M/1Y chart)
- [x] Fixes: search race/debounce, watchlist star (dark mode), chart overflow, ETF fundamentals (INTL), formatted deep analysis

---

### 2026-06-02 — Session summary (Module 2 + wellness UI)

**Done (full day)**

- [x] Module 2 backend + mobile (Wealth, buy/sell, performance, closed positions)
- [x] Wellness UI Option C: Pulse · Spend · (+) · Wealth · You
- [x] Fixes: Buy/Sell navigation; Trade history label; Polygon + Upstash on device

**Next session (completed since)**

- [x] Module 3 — Stock analyzer
- [x] Module 4 — Daily picks

---

### 2026-06-02 — Portfolio performance chart

- [x] `GET /portfolio/performance?months=6`
- [x] Wealth **Performance** chart (value vs cost basis)

---

### 2026-06-02 — Wealth: allocation + buy/sell

- [x] Allocation donut on Wealth
- [x] Holding detail: Buy more / Sell, trade history
- [x] Trade modal: latest price, sell max validation

---

### 2026-06-02 — Closed positions history

- [x] `GET /portfolio/holdings/closed`
- [x] Wealth → **Closed positions** → read-only trade history

---

### 2026-06-02 — Wellness UI revamp (Option C)

- [x] Tabs: Pulse · Spend · (+) · Wealth · You
- [x] Pulse: net worth hero, quick actions, Grow teasers
- [x] Plan & budgets on stack (was Budget tab)

---

### 2026-06-02 — Module 2 started (Portfolio)

- [x] Migration `0004`, market adapter, portfolio APIs
- [x] First mobile portfolio flow; device verified

---

### 2026-06-01 — Module 1 complete + UI polish

- [x] **Git** `0a6e4f5` — Module 1 money tracker (backend + Expo)
- [x] **Git** `6dd0113` — Theme switcher, Option B nav (later superseded by Option C)
- [x] AI categorization, cashflow chart, category colors `0003`
- [x] App verified on device (Expo SDK 56)

---

## Template (copy for each new day)

```markdown
### YYYY-MM-DD — short title

**Goals**

- 

**Done**

- [x] 

**Blocked**

- 

**Next session**

- [ ] 
```

---

*Last updated: 2026-06-01 — Modules 1–4 complete on device; Module 5 next; Railway deferred*
