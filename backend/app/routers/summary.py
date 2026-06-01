from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.summary import CashflowEntryResponse, MonthlySummaryResponse
from app.services import summary_service

router = APIRouter(prefix="/summary", tags=["Summary"])


@router.get("/monthly", response_model=MonthlySummaryResponse)
async def get_monthly_summary(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> MonthlySummaryResponse:
    return await summary_service.get_monthly_summary(db, user_id, month, year)


@router.get("/cashflow", response_model=list[CashflowEntryResponse])
async def get_cashflow_trend(
    months: int = Query(default=6, ge=1, le=24),
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[CashflowEntryResponse]:
    return await summary_service.get_cashflow_trend(
        db, user_id, months, end_month=month, end_year=year
    )
