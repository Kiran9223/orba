"""Stock fundamentals via yfinance."""

import asyncio
import logging

from app.schemas.analyzer import FundamentalsResponse

logger = logging.getLogger(__name__)


def _fetch_sync(symbol: str) -> FundamentalsResponse:
    sym = symbol.strip().upper()
    try:
        import yfinance as yf

        info = yf.Ticker(sym).info or {}
        quote_type = info.get("quoteType")
        # ETFs/funds use category + totalAssets instead of sector + marketCap.
        sector = info.get("sector") or info.get("category") or info.get("industry")
        cap_raw = info.get("marketCap") or info.get("totalAssets") or info.get("enterpriseValue")
        return FundamentalsResponse(
            symbol=sym,
            company_name=info.get("shortName") or info.get("longName"),
            quote_type=str(quote_type) if quote_type else None,
            sector=sector,
            market_cap=float(cap_raw) if cap_raw else None,
            pe_ratio=float(info["trailingPE"]) if info.get("trailingPE") else None,
            eps=float(info["trailingEps"]) if info.get("trailingEps") else None,
            dividend_yield=float(info["dividendYield"]) if info.get("dividendYield") else None,
            fifty_two_week_high=float(info["fiftyTwoWeekHigh"])
            if info.get("fiftyTwoWeekHigh")
            else None,
            fifty_two_week_low=float(info["fiftyTwoWeekLow"])
            if info.get("fiftyTwoWeekLow")
            else None,
            data_source="yfinance",
        )
    except Exception as e:
        logger.warning("fundamentals %s: %s", sym, e)
        return FundamentalsResponse(symbol=sym, data_source="yfinance")


async def get_fundamentals(symbol: str) -> FundamentalsResponse:
    """Load key fundamentals for a ticker."""
    return await asyncio.to_thread(_fetch_sync, symbol)
