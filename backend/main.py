from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import api_router
from app.routers.auth import router as auth_router
from app.routers.couple_ws import router as couple_ws_router

app = FastAPI(title="Orba")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(api_router, prefix="/api/v1")
app.include_router(couple_ws_router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok", "app": "Orba"}
