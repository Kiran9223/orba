"""CRUD for user payment methods (cards)."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.payment_method import PaymentMethod
from app.schemas.payment_method import (
    PaymentMethodCreate,
    PaymentMethodResponse,
    PaymentMethodUpdate,
)


async def list_payment_methods(
    db: AsyncSession, user_id: str, *, include_inactive: bool = False
) -> list[PaymentMethodResponse]:
    """Return payment methods for the user; active only unless include_inactive."""
    user_uuid = uuid.UUID(user_id)
    stmt = select(PaymentMethod).where(PaymentMethod.user_id == user_uuid)
    if not include_inactive:
        stmt = stmt.where(PaymentMethod.is_active.is_(True))
    stmt = stmt.order_by(PaymentMethod.is_active.desc(), PaymentMethod.name.asc())
    result = await db.execute(stmt)
    return [PaymentMethodResponse.model_validate(p) for p in result.scalars().all()]


async def create_payment_method(
    db: AsyncSession, user_id: str, data: PaymentMethodCreate
) -> PaymentMethodResponse:
    """Create a payment method owned by the user."""
    user_uuid = uuid.UUID(user_id)
    row = PaymentMethod(
        user_id=user_uuid,
        name=data.name,
        last_four=data.last_four,
        color=data.color,
        is_active=True,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    return PaymentMethodResponse.model_validate(row)


async def update_payment_method(
    db: AsyncSession, user_id: str, method_id: uuid.UUID, data: PaymentMethodUpdate
) -> PaymentMethodResponse:
    """Update a payment method (active or archived)."""
    row = await _get_owned(db, user_id, method_id, include_inactive=True)
    if data.name is not None:
        row.name = data.name
    if data.last_four is not None:
        row.last_four = data.last_four
    if data.color is not None:
        row.color = data.color
    await db.commit()
    await db.refresh(row)
    return PaymentMethodResponse.model_validate(row)


async def archive_payment_method(
    db: AsyncSession, user_id: str, method_id: uuid.UUID
) -> None:
    """Soft-delete a payment method; past expenses keep the card tag."""
    row = await _get_owned(db, user_id, method_id)
    row.is_active = False
    await db.commit()


async def restore_payment_method(
    db: AsyncSession, user_id: str, method_id: uuid.UUID
) -> PaymentMethodResponse:
    """Reactivate an archived payment method."""
    row = await _get_owned(db, user_id, method_id, include_inactive=True)
    row.is_active = True
    await db.commit()
    await db.refresh(row)
    return PaymentMethodResponse.model_validate(row)


async def validate_payment_method_id(
    db: AsyncSession,
    user_id: str,
    method_id: uuid.UUID | None,
    *,
    allow_inactive: bool = False,
) -> None:
    """Raise 400 if payment method id is invalid or archived when not allowed."""
    if method_id is None:
        return
    row = await _get_owned(db, user_id, method_id, optional=True, include_inactive=True)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payment method",
        )
    if not row.is_active and not allow_inactive:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot assign an archived card",
        )


async def _get_owned(
    db: AsyncSession,
    user_id: str,
    method_id: uuid.UUID,
    optional: bool = False,
    include_inactive: bool = False,
) -> PaymentMethod | None:
    user_uuid = uuid.UUID(user_id)
    stmt = select(PaymentMethod).where(
        PaymentMethod.id == method_id,
        PaymentMethod.user_id == user_uuid,
    )
    if not include_inactive:
        stmt = stmt.where(PaymentMethod.is_active.is_(True))
    result = await db.execute(stmt)
    row = result.scalar_one_or_none()
    if row is None and not optional:
        raise HTTPException(status_code=404, detail="Payment method not found")
    return row
