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

## Design system — Orba theme
Background:  #0E0F1A
Surface:     #16172A
Card:        #1E2035
Border:      #C8F135 (lime — toon outline on key cards)
Border soft: #2A2D4A
Text:        #F0F0F5
Muted:       #6B6E88

Accent colors (each has a role — stick to it):
Lime    #C8F135 — primary actions, income, positive
Coral   #FF6B6B — expenses, danger, over budget
Violet  #A78BFA — couple mode, AI features
Cyan    #3FEFCF — AI insights, data highlights
Amber   #FFB830 — warnings, budget alerts

Card style: border 2px solid accent, border-radius 18px,
            box-shadow 4px 4px 0 accent@30% opacity

## Build order (feature by feature)
1. Money tracker (current)
2. Portfolio tracker
3. Stock analyzer
4. Daily picks
5. AI financial chat
6. Couple mode

## Current focus
Module 1 — Money tracker
Step 1: Project scaffold + auth ✅ COMPLETE
Step 6: Mobile UI ⬅ NEXT (backend fully verified)