"""Market data adapter: Polygon primary, yfinance fallback, Redis quote cache."""

import asyncio
import logging
import os
from datetime import datetime, timezone

import httpx
import redis.asyncio as aioredis

from app.schemas.market import QuoteResponse

logger = logging.getLogger(__name__)

POLYGON_API_KEY = os.getenv("POLYGON_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
QUOTE_CACHE_TTL = 20
HTTP_TIMEOUT = 4.0


def _cache_key(symbol: str) -> str:
    return f"quote:{symbol.upper()}"


async def _cache_get(symbol: str) -> QuoteResponse | None:
    if not REDIS_URL:
        return None
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        raw = await r.get(_cache_key(symbol))
        await r.aclose()
        if not raw:
            return None
        return QuoteResponse.model_validate_json(raw)
    except Exception as e:
        logger.warning("quote cache read failed: %s", e)
        return None


async def _cache_set(quote: QuoteResponse) -> None:
    if not REDIS_URL:
        return
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        await r.setex(
            _cache_key(quote.symbol),
            QUOTE_CACHE_TTL,
            quote.model_dump_json(),
        )
        await r.aclose()
    except Exception as e:
        logger.warning("quote cache write failed: %s", e)


async def _fetch_polygon(symbol: str) -> QuoteResponse | None:
    """Previous close from Polygon (free tier — delayed)."""
    if not POLYGON_API_KEY:
        return None
    url = f"https://api.polygon.io/v2/aggs/ticker/{symbol}/prev"
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT) as client:
            resp = await client.get(url, params={"apiKey": POLYGON_API_KEY})
            if resp.status_code != 200:
                logger.warning("polygon %s status %s", symbol, resp.status_code)
                return None
            data = resp.json()
            results = data.get("results") or []
            if not results:
                return None
            bar = results[0]
            price = float(bar.get("c") or bar.get("close") or 0)
            if price <= 0:
                return None
            ts_ms = bar.get("t")
            as_of = (
                datetime.fromtimestamp(ts_ms / 1000, tz=timezone.utc)
                if ts_ms
                else datetime.now(timezone.utc)
            )
            return QuoteResponse(
                symbol=symbol,
                price=price,
                data_source="polygon",
                is_delayed=True,
                as_of=as_of,
            )
    except Exception as e:
        logger.warning("polygon fetch %s: %s", symbol, e)
        return None


def _fetch_yfinance_sync(symbol: str) -> QuoteResponse | None:
    """Last price via yfinance (unofficial, delayed)."""
    try:
        import yfinance as yf

        ticker = yf.Ticker(symbol)
        info = ticker.fast_info
        price = float(getattr(info, "last_price", None) or 0)
        if price <= 0:
            hist = ticker.history(period="5d")
            if hist.empty:
                return None
            price = float(hist["Close"].iloc[-1])
        name = None
        try:
            name = ticker.info.get("shortName") or ticker.info.get("longName")
        except Exception:
            pass
        return QuoteResponse(
            symbol=symbol,
            price=price,
            data_source="yfinance",
            is_delayed=True,
            as_of=datetime.now(timezone.utc),
            company_name=name,
        )
    except Exception as e:
        logger.warning("yfinance fetch %s: %s", symbol, e)
        return None


async def _fetch_yfinance(symbol: str) -> QuoteResponse | None:
    return await asyncio.to_thread(_fetch_yfinance_sync, symbol)


async def get_quote(symbol: str) -> QuoteResponse:
    """
    Return a quote for one symbol. Uses cache, then Polygon, then yfinance.
    Raises ValueError if no price is available.
    """
    sym = symbol.strip().upper()
    cached = await _cache_get(sym)
    if cached:
        return cached

    quote = await _fetch_polygon(sym)
    if quote is None:
        quote = await _fetch_yfinance(sym)
    if quote is None:
        raise ValueError(f"No quote available for {sym}")

    await _cache_set(quote)
    return quote


async def get_quotes(symbols: list[str]) -> dict[str, QuoteResponse]:
    """Batch quotes; missing symbols are omitted."""
    unique = list(dict.fromkeys(s.strip().upper() for s in symbols if s.strip()))
    out: dict[str, QuoteResponse] = {}
    for sym in unique:
        try:
            out[sym] = await get_quote(sym)
        except ValueError:
            continue
    return out
