"""Historical price bars for stock charts."""

import asyncio
import logging
from datetime import datetime, timezone

import httpx

from app.schemas.analyzer import ChartRange, ChartResponse, PriceBar
from app.services.market_data.adapter import HTTP_TIMEOUT, POLYGON_API_KEY

logger = logging.getLogger(__name__)

_RANGE_CONFIG: dict[ChartRange, dict[str, str]] = {
    "1d": {"period": "1d", "interval": "15m", "polygon_mult": "15", "polygon_span": "minute", "days": 1},
    "1w": {"period": "5d", "interval": "1h", "polygon_mult": "1", "polygon_span": "hour", "days": 7},
    "1m": {"period": "1mo", "interval": "1d", "polygon_mult": "1", "polygon_span": "day", "days": 32},
    "1y": {"period": "1y", "interval": "1d", "polygon_mult": "1", "polygon_span": "day", "days": 370},
}


def _yf_bars_sync(symbol: str, range_key: ChartRange) -> list[PriceBar]:
    try:
        import yfinance as yf

        cfg = _RANGE_CONFIG[range_key]
        hist = yf.Ticker(symbol).history(period=cfg["period"], interval=cfg["interval"])
        if hist is None or hist.empty:
            return []
        bars: list[PriceBar] = []
        for idx, row in hist.iterrows():
            ts = idx.to_pydatetime()
            if ts.tzinfo is None:
                ts = ts.replace(tzinfo=timezone.utc)
            close = float(row.get("Close") or 0)
            if close > 0:
                bars.append(PriceBar(timestamp=ts, close=round(close, 4)))
        return bars
    except Exception as e:
        logger.warning("yfinance chart %s %s: %s", symbol, range_key, e)
        return []


async def _polygon_bars(symbol: str, range_key: ChartRange) -> list[PriceBar]:
    if not POLYGON_API_KEY:
        return []
    from datetime import date, timedelta

    cfg = _RANGE_CONFIG[range_key]
    end = date.today()
    start = end - timedelta(days=int(cfg["days"]))
    url = (
        f"https://api.polygon.io/v2/aggs/ticker/{symbol}/range/"
        f"{cfg['polygon_mult']}/{cfg['polygon_span']}/{start}/{end}"
    )
    try:
        async with httpx.AsyncClient(timeout=HTTP_TIMEOUT) as client:
            resp = await client.get(
                url,
                params={"apiKey": POLYGON_API_KEY, "adjusted": "true", "sort": "asc"},
            )
            if resp.status_code != 200:
                return []
            bars: list[PriceBar] = []
            for row in resp.json().get("results") or []:
                ts_ms = row.get("t")
                c = float(row.get("c") or 0)
                if ts_ms and c > 0:
                    bars.append(
                        PriceBar(
                            timestamp=datetime.fromtimestamp(ts_ms / 1000, tz=timezone.utc),
                            close=round(c, 4),
                        )
                    )
            return bars
    except Exception as e:
        logger.warning("polygon chart %s: %s", symbol, e)
        return []


async def get_price_chart(symbol: str, range_key: ChartRange) -> ChartResponse:
    """Return OHLC close series for the requested range."""
    sym = symbol.strip().upper()
    bars = await _polygon_bars(sym, range_key)
    source = "polygon"
    if not bars:
        bars = await asyncio.to_thread(_yf_bars_sync, sym, range_key)
        source = "yfinance"
    return ChartResponse(
        symbol=sym,
        range=range_key,
        bars=bars,
        data_source=source,
        is_delayed=True,
    )
