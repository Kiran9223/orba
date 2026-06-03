from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.picks import DailyPicksHistoryResponse, DailyPicksResponse
from app.services import picks_service

router = APIRouter(prefix="/picks", tags=["Daily picks"])


@router.get("/today", response_model=DailyPicksResponse)
async def today_picks(
    db: AsyncSession = Depends(get_db),
    _user_id: str = Depends(get_current_user),
) -> DailyPicksResponse:
    """Top 5 screened picks for today with AI or rule-based rationale."""
    return await picks_service.get_or_create_today(db)


@router.get("/date/{pick_date}", response_model=DailyPicksResponse)
async def picks_for_date(
    pick_date: date,
    db: AsyncSession = Depends(get_db),
    _user_id: str = Depends(get_current_user),
) -> DailyPicksResponse:
    """Load one saved daily snapshot (top 5 + rationales frozen for that day)."""
    batch = await picks_service.get_batch_for_date(db, pick_date)
    if batch is None:
        raise HTTPException(status_code=404, detail="No picks saved for that date")
    return batch


@router.get("/history", response_model=DailyPicksHistoryResponse)
async def picks_history(
    days: int = Query(30, ge=1, le=90),
    db: AsyncSession = Depends(get_db),
    _user_id: str = Depends(get_current_user),
) -> DailyPicksHistoryResponse:
    """Recent daily pick batches with return-since-pick when available."""
    return await picks_service.get_history(db, days)
