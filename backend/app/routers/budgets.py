import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.budget import BudgetCreate, BudgetResponse, BudgetStatusResponse
from app.services import budget_service

router = APIRouter(prefix="/budgets", tags=["Budgets"])


@router.post("", response_model=BudgetResponse, status_code=status.HTTP_201_CREATED)
async def create_budget(
    data: BudgetCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> BudgetResponse:
    return await budget_service.create_budget(db, user_id, data)


@router.get("/status", response_model=list[BudgetStatusResponse])
async def get_budget_status(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[BudgetStatusResponse]:
    return await budget_service.get_budget_status(db, user_id, month, year)


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(
    budget_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await budget_service.delete_budget(db, user_id, budget_id)
