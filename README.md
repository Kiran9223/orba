# Orba

Monorepo for the Orba app — React Native (Expo) frontend + FastAPI backend.

## Structure

```
orba/
├── backend/   FastAPI + SQLAlchemy + Alembic
└── mobile/    Expo React Native app
```

## Backend quick-start

```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --reload
```

Health check: `GET http://localhost:8000/health`
