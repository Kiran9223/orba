from fastapi import APIRouter, Depends, HTTPException, Query

from app.core.auth import get_current_user
from app.schemas.market import QuoteResponse
from app.services.market_data import get_quote, get_quotes

router = APIRouter(prefix="/market", tags=["Market"])


@router.get("/quote/{symbol}", response_model=QuoteResponse)
async def quote(
    symbol: str,
    _user_id: str = Depends(get_current_user),
) -> QuoteResponse:
    try:
        return await get_quote(symbol)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e)) from e


@router.get("/quotes", response_model=list[QuoteResponse])
async def quotes_batch(
    symbols: str = Query(..., description="Comma-separated tickers, e.g. AAPL,MSFT"),
    _user_id: str = Depends(get_current_user),
) -> list[QuoteResponse]:
    parts = [s.strip() for s in symbols.split(",") if s.strip()]
    if not parts:
        raise HTTPException(status_code=400, detail="symbols required")
    found = await get_quotes(parts)
    if not found:
        raise HTTPException(status_code=404, detail="No quotes found")
    return list(found.values())
