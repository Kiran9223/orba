"""Month-end close prices for portfolio performance charts."""

import asyncio
import calendar
import logging
from datetime import date, datetime, timezone

import httpx
import redis.asyncio as aioredis

from app.services.market_data.adapter import HTTP_TIMEOUT, POLYGON_API_KEY, REDIS_URL

logger = logging.getLogger(__name__)

HIST_CACHE_TTL = 86400  # 24h


def _cache_key(symbol: str, year: int, month: int) -> str:
    return f"hist:{symbol.upper()}:{year}-{month:02d}"


def _month_end(year: int, month: int) -> date:
    last = calendar.monthrange(year, month)[1]
    return date(year, month, last)


async def _cache_get(symbol: str, year: int, month: int) -> float | None:
    if not REDIS_URL:
        return None
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        raw = await r.get(_cache_key(symbol, year, month))
        await r.aclose()
        return float(raw) if raw else None
    except Exception as e:
        logger.warning("hist cache read: %s", e)
        return None


async def _cache_set(symbol: str, year: int, month: int, price: float) -> None:
    if not REDIS_URL:
        return
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        await r.setex(_cache_key(symbol, year, month), HIST_CACHE_TTL, str(price))
        await r.aclose()
    except Exception as e:
        logger.warning("hist cache write: %s", e)


def _yfinance_month_close_sync(symbol: str, year: int, month: int) -> float | None:
    try:
        import yfinance as yf

        start = date(year, month, 1)
        end = _month_end(year, month)
        hist = yf.Ticker(symbol).history(start=start.isoformat(), end=end.isoformat())
        if hist is None or hist.empty:
            return None
        return float(hist["Close"].iloc[-1])
    except Exception as e:
        logger.warning("yfinance hist %s %s-%s: %s", symbol, year, month, e)
        return None


async def _polygon_month_close(symbol: str, year: int, month: int) -> float | None:
    if not POLYGON_API_KEY:
        return None
    start = date(year, month, 1)
    end = _month_end(year, month)
    url = f"https://api.polygon.io/v2/aggs/ticker/{symbol}/range/1/day/{start}/{end}"
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT) as client:
            resp = await client.get(
                url,
                params={"apiKey": POLYGON_API_KEY, "adjusted": "true", "sort": "asc"},
            )
            if resp.status_code != 200:
                return None
            results = resp.json().get("results") or []
            if not results:
                return None
            return float(results[-1].get("c") or 0) or None
    except Exception as e:
        logger.warning("polygon hist %s: %s", symbol, e)
        return None


async def get_month_end_close(symbol: str, year: int, month: int) -> float | None:
    """
    Return the closing price for a symbol on the last trading day of the given month.
    Uses Redis cache, then yfinance, then Polygon.
    """
    sym = symbol.strip().upper()
    today = date.today()
    if year == today.year and month == today.month:
        return None

    cached = await _cache_get(sym, year, month)
    if cached and cached > 0:
        return cached

    price = await asyncio.to_thread(_yfinance_month_close_sync, sym, year, month)
    if price is None or price <= 0:
        price = await _polygon_month_close(sym, year, month)

    if price and price > 0:
        await _cache_set(sym, year, month, price)
        return price
    return None
