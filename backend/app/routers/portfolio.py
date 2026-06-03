import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.portfolio import (
    HoldingCreate,
    HoldingResponse,
    HoldingTransactionCreate,
    HoldingTransactionResponse,
    HoldingWithQuoteResponse,
    NetWorthResponse,
    PortfolioPerformanceResponse,
    PortfolioSummaryResponse,
)
from app.services import portfolio_service

router = APIRouter(prefix="/portfolio", tags=["Portfolio"])


@router.post(
    "/holdings",
    response_model=HoldingResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_holding(
    data: HoldingCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> HoldingResponse:
    return await portfolio_service.create_holding(db, user_id, data)


@router.get("/holdings", response_model=list[HoldingWithQuoteResponse])
async def list_holdings(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[HoldingWithQuoteResponse]:
    return await portfolio_service.list_holdings_with_quotes(db, user_id)


@router.get("/holdings/closed", response_model=list[HoldingResponse])
async def list_closed_holdings(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[HoldingResponse]:
    return await portfolio_service.list_closed_holdings(db, user_id)


@router.delete("/holdings/{holding_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_holding(
    holding_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await portfolio_service.delete_holding(db, user_id, holding_id)


@router.post(
    "/holdings/{holding_id}/transactions",
    response_model=HoldingTransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_transaction(
    holding_id: uuid.UUID,
    data: HoldingTransactionCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> HoldingTransactionResponse:
    return await portfolio_service.add_transaction(db, user_id, holding_id, data)


@router.get(
    "/holdings/{holding_id}/transactions",
    response_model=list[HoldingTransactionResponse],
)
async def list_transactions(
    holding_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[HoldingTransactionResponse]:
    return await portfolio_service.list_transactions(db, user_id, holding_id)


@router.get("/performance", response_model=PortfolioPerformanceResponse)
async def portfolio_performance(
    months: int = Query(6, ge=1, le=24),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> PortfolioPerformanceResponse:
    return await portfolio_service.get_portfolio_performance(db, user_id, months)


@router.get("/summary", response_model=PortfolioSummaryResponse)
async def portfolio_summary(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> PortfolioSummaryResponse:
    return await portfolio_service.get_portfolio_summary(db, user_id)


@router.get("/net-worth", response_model=NetWorthResponse)
async def net_worth(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> NetWorthResponse:
    return await portfolio_service.get_net_worth(db, user_id)
