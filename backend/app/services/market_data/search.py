"""Ticker search — Polygon reference API with symbol fallback."""

import logging

import httpx

from app.schemas.analyzer import TickerSearchResult
from app.services.market_data.adapter import HTTP_TIMEOUT, POLYGON_API_KEY

logger = logging.getLogger(__name__)


async def search_tickers(query: str, limit: int = 10) -> list[TickerSearchResult]:
    """
    Search US stock tickers by symbol or company name prefix.
    Falls back to exact symbol match when Polygon is unavailable.
    """
    q = query.strip()
    if not q:
        return []

    limit = max(1, min(limit, 20))
    results: list[TickerSearchResult] = []

    if POLYGON_API_KEY:
        url = "https://api.polygon.io/v3/reference/tickers"
        try:
            async with httpx.AsyncClient(timeout=HTTP_TIMEOUT) as client:
                resp = await client.get(
                    url,
                    params={
                        "apiKey": POLYGON_API_KEY,
                        "search": q,
                        "active": "true",
                        "market": "stocks",
                        "limit": limit,
                    },
                )
                if resp.status_code == 200:
                    for row in resp.json().get("results") or []:
                        sym = (row.get("ticker") or "").upper()
                        if not sym:
                            continue
                        results.append(
                            TickerSearchResult(
                                symbol=sym,
                                name=row.get("name"),
                            )
                        )
        except Exception as e:
            logger.warning("polygon search: %s", e)

    if results:
        return results

    sym = q.upper()
    if 1 <= len(sym) <= 16 and sym.replace(".", "").isalnum():
        return [TickerSearchResult(symbol=sym, name=None)]
    return []
