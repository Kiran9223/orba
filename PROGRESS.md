# Orba — Daily Progress Log

Track what we ship each day. Update this at the end of a session (or start of the next one).

**How to use**

1. Add a new `## YYYY-MM-DD` section at the **top** of [Daily log](#daily-log) (newest first).
2. Check off module steps in [Module checklist](#module-checklist) when they are truly done.
3. Note blockers under **Blocked** so we do not lose context.

**Related docs:** [ORBA_COMPLETE_PLAN.md](ORBA_COMPLETE_PLAN.md) · [README.md](README.md) · [backend/DEPLOY.md](backend/DEPLOY.md) · [mobile/ON_DEVICE_GUIDE.md](mobile/ON_DEVICE_GUIDE.md)

---

## Progress snapshot (as of 2026-06-02)

Orba is a **financial wellness** app (not expense-only): **Pulse · Spend · (+) · Wealth · You** with Module 1 + Module 2 feature-complete on device over local backend.

| Area | Status |
|------|--------|
| **Module 1** — Money tracker | ✅ Backend + mobile verified on device |
| **Module 2** — Portfolio | ✅ Backend + mobile (quotes, P&L, allocation, performance, buy/sell, closed history) |
| **UI** — Wellness revamp (Option C) | ✅ Net worth on Pulse; Wealth tab; Grow teasers |
| **Deploy** — Railway + prod API URL | ⬜ Deferred (by choice) |
| **Modules 3–6** | ⬜ Not started |

### App map (what works today)

| Tab / area | Features |
|------------|----------|
| **Pulse** | Net worth hero, quick actions (log, stock, summary, plan), month flow, cashflow chart, Grow “coming soon” cards |
| **Spend** | Expenses by month, categories, swipe delete |
| **+** | Add expense or income |
| **Wealth** | Net worth, allocation donut, 6‑month performance, holdings list, add holding |
| **You** | Profile, theme (auto/light/dark), couple teaser, logout |
| **Stacks** | Monthly summary, Plan & budgets, holding detail, buy/sell trade, closed positions history |

### Backend highlights

- Auth: Supabase JWT (JWKS)
- Module 1: expenses, income, budgets, summary, cashflow, AI categorize (HF + keywords + Redis)
- Module 2: holdings, trades, `/portfolio/summary`, `/net-worth`, `/performance`, `/holdings/closed`, `/market/quote`
- Market data: Polygon → yfinance; quote cache 20s; historical month-end cache 24h

### Run locally

```text
backend:  uvicorn main:app --reload --host 0.0.0.0 --port 8000
mobile:   npx expo start  (EXPO_PUBLIC_API_URL = PC LAN IP on phone)
migrate:  alembic upgrade head   (through 0004)
```

---

## Module checklist

| Module | Focus | Status |
|--------|--------|--------|
| **1** | Money tracker (backend + mobile) | ✅ Done — device-tested |
| **2** | Portfolio tracker | ✅ Done — device-tested |
| **3** | Stock analyzer | ⬜ Not started |
| **4** | Daily picks | ⬜ Not started |
| **5** | AI financial chat | ⬜ Not started |
| **6** | Couple mode | ⬜ Not started |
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

---

## Daily log

<!-- Newest day at top -->

### 2026-06-02 — Session summary (Module 2 + wellness UI)

**Done (full day)**

- [x] Module 2 backend: holdings, trades, summary, net worth, performance, closed holdings, market quotes
- [x] Module 2 mobile: Wealth tab, add holding, allocation chart, performance chart, buy/sell, trade history
- [x] Closed positions section + read-only history after “Close position”
- [x] Wellness UI Option C: Pulse · Spend · (+) · Wealth · You
- [x] Fixes: Buy/Sell navigation; “DCA log” → **Trade history**; Polygon + Upstash wired on device

**Blocked**

- None for local dev

**Next session**

- [ ] Railway deploy ([backend/DEPLOY.md](backend/DEPLOY.md)) + `EXPO_PUBLIC_API_URL` for phone without PC
- [ ] Module 3 — Stock analyzer (or polish: sell-all shortcut, performance loading state)
- [ ] Git commit docs + Module 2 changes when ready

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
- [x] Trade API works for closed holdings

---

### 2026-06-02 — Wellness UI revamp (Option C)

- [x] Tabs: Pulse · Spend · (+) · Wealth · You
- [x] Pulse: net worth hero, quick actions, Grow teasers
- [x] Plan & budgets on stack (was Budget tab)

---

### 2026-06-02 — Module 2 started (Portfolio)

- [x] Migration `0004`, market adapter, portfolio APIs
- [x] First mobile portfolio flow; device verified (quotes + add holding)

---

### 2026-06-01 — Module 1 complete + UI polish

- [x] **Git** `0a6e4f5` — Module 1 money tracker (backend + Expo)
- [x] **Git** `6dd0113` — Theme switcher, Option B nav (later superseded by Option C)
- [x] AI categorization, cashflow chart, category colors `0003`
- [x] `PROGRESS.md`, plan docs, README, ON_DEVICE_GUIDE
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

*Last updated: 2026-06-02 — Module 1 & 2 complete on device; Railway deferred*
