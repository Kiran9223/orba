# Deploy Orba backend to Railway

## Prerequisites

- Railway account
- Supabase project (PostgreSQL + Auth)
- Upstash Redis (optional but recommended for categorization cache)

## Steps

1. Create a new Railway service from this repo (`backend/` as root or set root directory to `backend`).
2. Use the existing [Dockerfile](Dockerfile) — start command is already `uvicorn main:app --host 0.0.0.0 --port 8000`.
3. Set environment variables (same names as local `.env`):

| Variable | Notes |
|----------|--------|
| `DATABASE_URL` | Supabase **async** connection string (`postgresql+asyncpg://...`) |
| `DATABASE_URL_SYNC` | Supabase **sync** string for Alembic (`postgresql+psycopg2://...`) |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | Anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (server only) |
| `SUPABASE_JWT_SECRET` | If using legacy verification |
| `UPSTASH_REDIS_REST_URL` | Optional |
| `UPSTASH_REDIS_REST_TOKEN` | Optional |
| `HUGGINGFACE_API_KEY` | For expense categorization |
| `ANTHROPIC_API_KEY` | For future paid AI features |

4. Run migrations against production DB (from your machine or Railway one-off):

```bash
cd backend
alembic upgrade head
```

5. Verify: `GET https://<your-app>.up.railway.app/health`

6. Update mobile `.env`:

```env
EXPO_PUBLIC_API_URL=https://<your-app>.up.railway.app
```

Restart Expo after changing env vars.

## Module 1 completion checklist

- [ ] Health endpoint returns `ok` on Railway
- [ ] Sign up / login from physical device
- [ ] Add expense → appears on dashboard and expense list
- [ ] Set budget → progress shows on Budget tab
- [ ] Summary donut reflects spending by category
