"""Rule-based stock screener — P/E, momentum, volume (yfinance)."""

import asyncio
import logging
from dataclasses import dataclass

logger = logging.getLogger(__name__)

# Liquid US large/mid caps for daily screening (not personalized).
SCREENER_UNIVERSE: tuple[str, ...] = (
    "AAPL",
    "MSFT",
    "GOOGL",
    "AMZN",
    "NVDA",
    "META",
    "TSLA",
    "JPM",
    "V",
    "MA",
    "UNH",
    "JNJ",
    "XOM",
    "HD",
    "PG",
    "COST",
    "ABBV",
    "AVGO",
    "CRM",
    "AMD",
    "NFLX",
    "ORCL",
    "ADBE",
    "BAC",
    "WMT",
    "DIS",
    "INTC",
    "CSCO",
    "PEP",
    "KO",
    "TMO",
    "LIN",
    "ACN",
    "MCD",
    "ABT",
    "DHR",
    "TXN",
    "QCOM",
    "AMAT",
    "INTU",
)


@dataclass
class ScreenerCandidate:
    symbol: str
    company_name: str | None
    sector: str | None
    score: float
    price: float | None
    pe_ratio: float | None
    momentum_pct: float | None


def _pe_score(pe: float | None) -> float:
    """Prefer reasonable trailing P/E (8–35)."""
    if pe is None or pe <= 0 or pe > 80:
        return 0.0
    if 10 <= pe <= 28:
        return 30.0
    if pe < 10:
        return 20.0 + pe
    return max(0.0, 30.0 - (pe - 28) * 1.2)


def _momentum_score(pct: float | None) -> float:
    """Reward positive 1-month momentum, penalize large drops."""
    if pct is None:
        return 0.0
    if pct >= 15:
        return 35.0
    if pct >= 5:
        return 25.0 + pct * 0.5
    if pct >= 0:
        return 15.0 + pct
    if pct >= -10:
        return 10.0 + pct
    return 0.0


def _volume_score(avg_vol: float | None, median_vol: float) -> float:
    if not avg_vol or median_vol <= 0:
        return 0.0
    ratio = avg_vol / median_vol
    if ratio >= 1.5:
        return 20.0
    if ratio >= 1.0:
        return 12.0
    return 6.0


def _near_high_score(price: float | None, high_52: float | None) -> float:
    if not price or not high_52 or high_52 <= 0:
        return 0.0
    ratio = price / high_52
    if ratio >= 0.95:
        return 15.0
    if ratio >= 0.85:
        return 8.0
    return 0.0


def _screen_sync(limit: int = 5) -> list[ScreenerCandidate]:
    import yfinance as yf

    candidates: list[ScreenerCandidate] = []
    volumes: list[float] = []

    raw_rows: list[dict] = []
    for sym in SCREENER_UNIVERSE:
        try:
            ticker = yf.Ticker(sym)
            info = ticker.info or {}
            hist = ticker.history(period="1mo", interval="1d")
            if hist is None or hist.empty or len(hist) < 5:
                continue
            closes = hist["Close"].dropna()
            if len(closes) < 2:
                continue
            start = float(closes.iloc[0])
            end = float(closes.iloc[-1])
            momentum = ((end - start) / start) * 100.0 if start else None
            price = float(info.get("currentPrice") or info.get("regularMarketPrice") or end)
            pe = info.get("trailingPE")
            pe_f = float(pe) if pe is not None else None
            avg_vol = float(info.get("averageVolume") or info.get("averageVolume10days") or 0)
            if avg_vol > 0:
                volumes.append(avg_vol)
            raw_rows.append(
                {
                    "symbol": sym,
                    "company_name": info.get("shortName") or info.get("longName"),
                    "sector": info.get("sector"),
                    "price": price,
                    "pe_f": pe_f,
                    "momentum": momentum,
                    "avg_vol": avg_vol,
                    "high_52": float(info["fiftyTwoWeekHigh"])
                    if info.get("fiftyTwoWeekHigh")
                    else None,
                }
            )
        except Exception as e:
            logger.debug("screener skip %s: %s", sym, e)

    median_vol = sorted(volumes)[len(volumes) // 2] if volumes else 1.0

    for row in raw_rows:
        score = (
            _pe_score(row["pe_f"])
            + _momentum_score(row["momentum"])
            + _volume_score(row["avg_vol"], median_vol)
            + _near_high_score(row["price"], row["high_52"])
        )
        if score <= 0:
            continue
        candidates.append(
            ScreenerCandidate(
                symbol=row["symbol"],
                company_name=row["company_name"],
                sector=row["sector"],
                score=round(score, 2),
                price=row["price"],
                pe_ratio=row["pe_f"],
                momentum_pct=round(row["momentum"], 2) if row["momentum"] is not None else None,
            )
        )

    candidates.sort(key=lambda c: c.score, reverse=True)
    return candidates[: max(1, min(limit, 10))]


async def run_screener(limit: int = 5) -> list[ScreenerCandidate]:
    """Score universe and return top N candidates."""
    return await asyncio.to_thread(_screen_sync, limit)
