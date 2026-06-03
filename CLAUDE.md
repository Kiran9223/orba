# Orba — Monorepo

## What is Orba
A personal finance + stock market app with couple mode.
Built for 2 personal users (Android + iOS).

## Monorepo structure
- `backend/` — FastAPI, Python 3.11
- `mobile/` — React Native (Expo)

## Backend stack
- FastAPI + SQLAlchemy + Alembic
- Supabase (PostgreSQL + Auth)
- Upstash Redis (caching)
- HuggingFace Inference API (free AI)
- Anthropic Claude Sonnet (paid AI — use sparingly)

## Mobile stack
- React Native with Expo
- Cross-platform: Android (primary) + iOS (partner)

## AI routing rules (IMPORTANT — follow strictly)
- Expense categorization → HuggingFace bart-large-mnli (FREE)
- News sentiment → HuggingFace finbert (FREE)
- Deep stock analysis → Claude Sonnet (PAID, Redis cache 4h TTL)
- Financial Q&A chat → Claude Sonnet (PAID, max 10 calls/day/user)
- Compatibility score, health score → pure Python algorithm (FREE)
- Daily picks rationale → Claude Sonnet (PAID, generated once/day, cached)

## Backend conventions
- All routes return Pydantic schemas, never raw dicts
- JWT auth middleware on all routes except /auth/*
- Redis cache key format: {feature}:{user_id}:{params_hash}
- Always check Redis before calling Claude API
- Use async/await throughout
- Every service function must have a docstring
- Never expose Supabase keys or Anthropic API keys in responses

## Mobile conventions
- All API calls go through a central `api/client.ts` file
- JWT token stored in SecureStore (never AsyncStorage)
- No API keys in mobile code ever
- Use React Navigation for routing

## Design system — Orba dual theme

### Light mode — Crayon World
Background:  #FFFBEE
Card:        #FFFFFF
Outline:     #1A1A1A (bold toon borders + shadows)
Shadow:      4px 4px 0 #1A1A1A
Primary:     #44CC88 (green — actions, income, positive)
Highlight:   #FFD966 (yellow — tags, badges)
Expense:     #EE3333
Warning:     #FF9900
AI/Couple:   #7C6FF7

### Dark mode — Soft Gold
Background:  #0E0F1A
Surface:     #16172A
Card:        #1E2035
Outline:     #F5C842 (gold — toon borders on key cards)
Border soft: #2A2D4A
Shadow:      3px 3px 0 #AA880055
Primary:     #F5C842 (gold — actions, income, positive)
Expense:     #FF6B6B (coral)
Warning:     #FFB830 (amber)
AI/Couple:   #A78BFA (violet)
Highlight:   #3FEFCF (cyan)
Text:        #F0F0F5
Muted:       #6B6E88

### Toon card rules (both modes)
- Key cards: 2px solid border in primary color + toon shadow
- Soft cards: 1.5px border in borderSoft, no shadow
- Border radius: 16–18px on cards, 999px on pills/buttons
- Font weights: 900 for numbers, 800 for labels, 600 for secondary
- Mode switching: useColorScheme() hook, no manual toggle needed

## Build order (feature by feature)
1. Money tracker (current)
2. Portfolio tracker
3. Stock analyzer
4. Daily picks
5. AI financial chat
6. Couple mode

## Current focus
Module 2 — Portfolio tracker
Steps 1–4 backend ✅ | Mobile basics ✅ | Charts + sell flow ⬅ NEXT
Module 1 step 7 (Railway) still pending