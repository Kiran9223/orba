import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.supabase import supabase
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, SignUpRequest


async def sign_up(db: AsyncSession, data: SignUpRequest) -> AuthResponse:
    """Register a new user via Supabase Auth and upsert a row in the users table."""
    response = supabase.auth.sign_up({"email": data.email, "password": data.password})
    if response.user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sign-up failed. The email may already be registered.",
        )

    user_id = uuid.UUID(response.user.id)
    access_token = response.session.access_token if response.session else ""

    result = await db.execute(select(User).where(User.id == user_id))
    existing = result.scalar_one_or_none()
    if existing is None:
        db.add(User(id=user_id, email=data.email, full_name=data.full_name))
    else:
        existing.full_name = data.full_name
    await db.commit()

    return AuthResponse(
        access_token=access_token,
        user_id=user_id,
        email=data.email,
        full_name=data.full_name,
    )


async def login(db: AsyncSession, data: LoginRequest) -> AuthResponse:
    """Authenticate via Supabase Auth and return an access token with user details."""
    try:
        response = supabase.auth.sign_in_with_password(
            {"email": data.email, "password": data.password}
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if response.user is None or response.session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    user_id = uuid.UUID(response.user.id)
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    return AuthResponse(
        access_token=response.session.access_token,
        user_id=user_id,
        email=response.user.email,
        full_name=user.full_name if user else None,
    )
