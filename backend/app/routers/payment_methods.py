import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.payment_method import (
    PaymentMethodCreate,
    PaymentMethodResponse,
    PaymentMethodUpdate,
)
from app.services import payment_method_service

router = APIRouter(prefix="/payment-methods", tags=["Payment methods"])


@router.get("", response_model=list[PaymentMethodResponse])
async def list_payment_methods(
    include_inactive: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[PaymentMethodResponse]:
    return await payment_method_service.list_payment_methods(
        db, user_id, include_inactive=include_inactive
    )


@router.post("", response_model=PaymentMethodResponse, status_code=status.HTTP_201_CREATED)
async def create_payment_method(
    data: PaymentMethodCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> PaymentMethodResponse:
    return await payment_method_service.create_payment_method(db, user_id, data)


@router.patch("/{method_id}", response_model=PaymentMethodResponse)
async def update_payment_method(
    method_id: uuid.UUID,
    data: PaymentMethodUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> PaymentMethodResponse:
    return await payment_method_service.update_payment_method(db, user_id, method_id, data)


@router.delete("/{method_id}", status_code=status.HTTP_204_NO_CONTENT)
async def archive_payment_method(
    method_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await payment_method_service.archive_payment_method(db, user_id, method_id)


@router.post("/{method_id}/restore", response_model=PaymentMethodResponse)
async def restore_payment_method(
    method_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> PaymentMethodResponse:
    return await payment_method_service.restore_payment_method(db, user_id, method_id)
