import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.expense import ExpenseCreate, ExpenseResponse, ExpenseUpdate
from app.services import expense_service

router = APIRouter(prefix="/expenses", tags=["Expenses"])


@router.post("", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
async def create_expense(
    data: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> ExpenseResponse:
    return await expense_service.create_expense(db, user_id, data)


@router.get("", response_model=list[ExpenseResponse])
async def get_expenses(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000),
    category_id: uuid.UUID | None = Query(default=None),
    payment_method_id: uuid.UUID | None = Query(default=None),
    without_card: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[ExpenseResponse]:
    return await expense_service.get_expenses(
        db,
        user_id,
        month,
        year,
        category_id,
        payment_method_id,
        without_card,
    )


@router.post("/detect-recurring", response_model=list[ExpenseResponse])
async def detect_recurring(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[ExpenseResponse]:
    return await expense_service.detect_recurring(db, user_id)


@router.put("/{expense_id}", response_model=ExpenseResponse)
async def update_expense(
    expense_id: uuid.UUID,
    data: ExpenseUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> ExpenseResponse:
    return await expense_service.update_expense(db, user_id, expense_id, data)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_expense(
    expense_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await expense_service.delete_expense(db, user_id, expense_id)
