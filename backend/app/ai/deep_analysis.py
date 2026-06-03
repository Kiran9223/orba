"""Claude deep stock analysis — cached 4h per user+symbol."""

import logging
import os
from datetime import datetime, timezone

import redis.asyncio as aioredis

from app.schemas.analyzer import DeepAnalysisResponse
from app.schemas.analyzer import FundamentalsResponse
from app.schemas.market import QuoteResponse

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
CACHE_TTL = 4 * 3600


def _cache_key(user_id: str, symbol: str) -> str:
    return f"analyze:{user_id}:{symbol.upper()}"


async def generate_deep_analysis(
    user_id: str,
    symbol: str,
    quote: QuoteResponse,
    fundamentals: FundamentalsResponse,
) -> DeepAnalysisResponse:
    """
    Return Claude analysis for a stock. Uses Redis cache (4h TTL).
    Raises ValueError if API key missing or Claude call fails.
    """
    sym = symbol.strip().upper()
    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            cached = await r.get(_cache_key(user_id, sym))
            await r.aclose()
            if cached:
                return DeepAnalysisResponse(
                    symbol=sym,
                    analysis=cached,
                    cached=True,
                    generated_at=datetime.now(timezone.utc),
                )
        except Exception as e:
            logger.warning("analysis cache read: %s", e)

    if not ANTHROPIC_API_KEY:
        raise ValueError("Deep analysis is not configured (missing ANTHROPIC_API_KEY)")

    prompt = f"""You are a concise financial analyst. Analyze {sym} for a retail investor.

Current price: ${quote.price:.2f} (source: {quote.data_source}, delayed={quote.is_delayed})
Company: {fundamentals.company_name or 'Unknown'}
Sector: {fundamentals.sector or 'N/A'}
Market cap: {fundamentals.market_cap or 'N/A'}
P/E: {fundamentals.pe_ratio or 'N/A'}
EPS: {fundamentals.eps or 'N/A'}
52w range: {fundamentals.fifty_two_week_low} - {fundamentals.fifty_two_week_high}

Write 3 short sections:
1. Snapshot (what the company does, size)
2. Bull case (2-3 bullets)
3. Risks (2-3 bullets)

Format rules (important):
- Plain text only — no markdown, no # headers, no ** or * for emphasis.
- Section titles on their own line in Title Case (e.g. "Bull case").
- Bullet lines start with a hyphen and space (e.g. "- Revenue growing").
Keep under 250 words. Not financial advice."""

    def _call_claude() -> str:
        import anthropic

        client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=600,
            messages=[{"role": "user", "content": prompt}],
        )
        text = ""
        for block in message.content:
            if hasattr(block, "text"):
                text += block.text
        return text.strip() or "No analysis generated."

    try:
        import asyncio

        analysis = await asyncio.to_thread(_call_claude)
    except Exception as e:
        logger.warning("claude analysis %s: %s", sym, e)
        raise ValueError("Could not generate analysis") from e

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            await r.setex(_cache_key(user_id, sym), CACHE_TTL, analysis)
            await r.aclose()
        except Exception as e:
            logger.warning("analysis cache write: %s", e)

    return DeepAnalysisResponse(
        symbol=sym,
        analysis=analysis,
        cached=False,
        generated_at=datetime.now(timezone.utc),
    )
