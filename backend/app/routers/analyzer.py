import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.deep_analysis import generate_deep_analysis
from app.ai.sentiment import get_news_sentiment
from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.analyzer import (
    ChartRange,
    ChartResponse,
    DeepAnalysisResponse,
    FundamentalsResponse,
    SentimentResponse,
    TickerSearchResult,
    WatchlistCreate,
    WatchlistItemResponse,
)
from app.services import watchlist_service
from app.services.market_data import get_quote
from app.services.market_data.charts import get_price_chart
from app.services.market_data.fundamentals import get_fundamentals
from app.services.market_data.search import search_tickers

router = APIRouter(prefix="/analyzer", tags=["Analyzer"])


@router.get("/search", response_model=list[TickerSearchResult])
async def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(10, ge=1, le=20),
    _user_id: str = Depends(get_current_user),
) -> list[TickerSearchResult]:
    return await search_tickers(q, limit)


@router.get("/watchlist", response_model=list[WatchlistItemResponse])
async def get_watchlist(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[WatchlistItemResponse]:
    return await watchlist_service.list_watchlist(db, user_id)


@router.post("/watchlist", response_model=WatchlistItemResponse, status_code=201)
async def post_watchlist(
    data: WatchlistCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> WatchlistItemResponse:
    return await watchlist_service.add_watchlist(db, user_id, data)


@router.delete("/watchlist/{item_id}", status_code=204)
async def delete_watchlist_item(
    item_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await watchlist_service.remove_watchlist(db, user_id, item_id)


@router.get("/{symbol}/chart", response_model=ChartResponse)
async def chart(
    symbol: str,
    range: ChartRange = Query("1m"),
    _user_id: str = Depends(get_current_user),
) -> ChartResponse:
    result = await get_price_chart(symbol, range)
    if not result.bars:
        raise HTTPException(status_code=404, detail="No chart data for this symbol")
    return result


@router.get("/{symbol}/fundamentals", response_model=FundamentalsResponse)
async def fundamentals(
    symbol: str,
    _user_id: str = Depends(get_current_user),
) -> FundamentalsResponse:
    return await get_fundamentals(symbol)


@router.get("/{symbol}/sentiment", response_model=SentimentResponse)
async def sentiment(
    symbol: str,
    _user_id: str = Depends(get_current_user),
) -> SentimentResponse:
    return await get_news_sentiment(symbol)


@router.post("/{symbol}/analyze", response_model=DeepAnalysisResponse)
async def deep_analyze(
    symbol: str,
    user_id: str = Depends(get_current_user),
) -> DeepAnalysisResponse:
    try:
        quote = await get_quote(symbol)
        fund = await get_fundamentals(symbol)
        return await generate_deep_analysis(user_id, symbol, quote, fund)
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e)) from e
