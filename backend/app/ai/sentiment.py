"""News sentiment via HuggingFace FinBERT."""

import asyncio
import logging
import os

import httpx
import redis.asyncio as aioredis

from app.schemas.analyzer import NewsSentimentItem, SentimentResponse

logger = logging.getLogger(__name__)

HF_API_KEY = os.getenv("HUGGINGFACE_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
HF_URL = "https://router.huggingface.co/hf-inference/models/ProsusAI/finbert"
LEGACY_HF_URL = "https://api-inference.huggingface.co/models/ProsusAI/finbert"
CACHE_TTL = 3600


def _cache_key(symbol: str) -> str:
    return f"sentiment:v1:{symbol.upper()}"


def _extract_title(item: dict) -> str | None:
    """yfinance v0.2+ nests title under content.title."""
    title = item.get("title")
    if title:
        return str(title)
    content = item.get("content")
    if isinstance(content, dict) and content.get("title"):
        return str(content["title"])
    return None


def _headlines_sync(symbol: str) -> list[str]:
    try:
        import yfinance as yf

        news = yf.Ticker(symbol).news or []
        titles: list[str] = []
        for item in news[:8]:
            if not isinstance(item, dict):
                continue
            title = _extract_title(item)
            if title:
                titles.append(title[:256])
        return titles
    except Exception as e:
        logger.warning("news %s: %s", symbol, e)
        return []


async def _classify_text(text: str) -> tuple[str, float]:
    """Return label and confidence for one headline."""
    headers = {"Authorization": f"Bearer {HF_API_KEY}"} if HF_API_KEY else {}
    payload = {"inputs": text}
    for url in (HF_URL, LEGACY_HF_URL):
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(url, json=payload, headers=headers)
                if resp.status_code != 200:
                    continue
                data = resp.json()
                if isinstance(data, list) and data and isinstance(data[0], list):
                    best = max(data[0], key=lambda x: float(x.get("score", 0)))
                    return str(best.get("label", "neutral")).lower(), float(best.get("score", 0))
        except Exception as e:
            logger.warning("finbert: %s", e)
    return "neutral", 0.5


def _aggregate(items: list[NewsSentimentItem]) -> tuple[str, float]:
    if not items:
        return "neutral", 0.0
    score_map = {"positive": 1.0, "negative": -1.0, "neutral": 0.0}
    total = 0.0
    weight = 0.0
    for it in items:
        sign = score_map.get(it.label.lower(), 0.0)
        total += sign * it.score
        weight += it.score
    avg = total / weight if weight else 0.0
    if avg > 0.15:
        return "positive", min(1.0, avg)
    if avg < -0.15:
        return "negative", min(1.0, abs(avg))
    return "neutral", 0.5


async def get_news_sentiment(symbol: str) -> SentimentResponse:
    """
    Fetch recent headlines and score with FinBERT.
    Cached per symbol for 1 hour.
    """
    sym = symbol.strip().upper()
    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            raw = await r.get(_cache_key(sym))
            await r.aclose()
            if raw:
                return SentimentResponse.model_validate_json(raw)
        except Exception as e:
            logger.warning("sentiment cache read: %s", e)

    titles = await asyncio.to_thread(_headlines_sync, sym)
    items: list[NewsSentimentItem] = []
    for title in titles:
        label, score = await _classify_text(title)
        items.append(NewsSentimentItem(title=title, label=label, score=round(score, 3)))

    overall_label, overall_score = _aggregate(items)
    result = SentimentResponse(
        symbol=sym,
        overall_label=overall_label,
        overall_score=round(overall_score, 3),
        headlines=items,
        data_source="yfinance+finbert" if items else "none",
        model="finbert" if HF_API_KEY and items else "keyword_fallback",
    )

    if not items:
        result.overall_label = "neutral"
        result.data_source = "no_news"

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            await r.setex(_cache_key(sym), CACHE_TTL, result.model_dump_json())
            await r.aclose()
        except Exception as e:
            logger.warning("sentiment cache write: %s", e)

    return result
