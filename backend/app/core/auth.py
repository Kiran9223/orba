import os
from functools import lru_cache

import httpx
from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL", "")

security = HTTPBearer()


@lru_cache(maxsize=1)
def get_jwks() -> dict:
    """Fetch Supabase public JWKS keys — cached after first call."""
    url = f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
    response = httpx.get(url, timeout=10)
    response.raise_for_status()
    return response.json()


def decode_user_id_from_token(token: str) -> str:
    """Validate JWT string and return Supabase user id (sub)."""
    try:
        jwks = get_jwks()
        payload = jwt.decode(
            token,
            jwks,
            algorithms=["ES256", "HS256"],
            options={"verify_aud": False},
        )
        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token: no sub")
        return user_id
    except JWTError as e:
        print(f"JWT decode error: {type(e).__name__}: {e}")
        raise HTTPException(status_code=401, detail=f"Invalid or expired token: {str(e)}")


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> str:
    """Validate Supabase-issued Bearer JWT (ES256 or HS256) and return the sub claim."""
    return decode_user_id_from_token(credentials.credentials)
