"""Claude rationales for daily picks — cached 24h per calendar day."""

import json
import logging
import os
import re
from datetime import date

import redis.asyncio as aioredis

from app.services.market_data.screener import ScreenerCandidate

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
CACHE_TTL = 24 * 3600


def _cache_key(pick_date: date) -> str:
    return f"picks:rationale:{pick_date.isoformat()}"


def _fallback_rationale(candidate: ScreenerCandidate) -> str:
    parts: list[str] = []
    if candidate.momentum_pct is not None and candidate.momentum_pct > 0:
        parts.append(f"Up {candidate.momentum_pct:.1f}% over the past month")
    if candidate.pe_ratio is not None:
        parts.append(f"trailing P/E near {candidate.pe_ratio:.1f}")
    if candidate.sector:
        parts.append(f"{candidate.sector} sector")
    if not parts:
        return "Screened for balanced valuation, momentum, and liquidity."
    return ". ".join(parts) + "."


def _build_prompt(candidates: list[ScreenerCandidate]) -> str:
    lines = []
    for i, c in enumerate(candidates, 1):
        lines.append(
            f"{i}. {c.symbol} ({c.company_name or 'N/A'}) — score {c.score}, "
            f"P/E {c.pe_ratio or 'N/A'}, 1m momentum {c.momentum_pct or 'N/A'}%, "
            f"sector {c.sector or 'N/A'}, price ${c.price or 'N/A'}"
        )
    body = "\n".join(lines)
    return f"""You are a concise equity analyst. These stocks were ranked by a rule-based screener (P/E, momentum, volume).

{body}

For EACH symbol, write exactly 2 short sentences (plain text, no markdown, no bullets).
Return ONLY valid JSON array:
[{{"symbol":"SYM","rationale":"..."}}, ...]
Order must match the list. Not financial advice."""


def _parse_rationales(text: str, symbols: list[str]) -> dict[str, str]:
    text = text.strip()
    try:
        start = text.find("[")
        end = text.rfind("]") + 1
        if start >= 0 and end > start:
            data = json.loads(text[start:end])
            out: dict[str, str] = {}
            for row in data:
                sym = (row.get("symbol") or "").upper()
                rat = (row.get("rationale") or "").strip()
                if sym and rat:
                    out[sym] = rat
            if out:
                return out
    except json.JSONDecodeError:
        pass

    out = {}
    for sym in symbols:
        pattern = rf"{sym}[:\s]+(.+?)(?=\n[A-Z]{{1,5}}[:\s]|\Z)"
        m = re.search(pattern, text, re.IGNORECASE | re.DOTALL)
        if m:
            out[sym] = m.group(1).strip()
    return out


async def generate_pick_rationales(
    pick_date: date,
    candidates: list[ScreenerCandidate],
) -> tuple[dict[str, str], bool]:
    """
    Return (symbol -> rationale, used_claude). Uses Redis (24h) then Claude; falls back to rule-based blurbs.
    """
    symbols = [c.symbol for c in candidates]
    fallback = {c.symbol: _fallback_rationale(c) for c in candidates}

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            cached = await r.get(_cache_key(pick_date))
            await r.aclose()
            if cached:
                parsed = json.loads(cached)
                merged = {**fallback, **{k.upper(): v for k, v in parsed.items()}}
                return merged, True
        except Exception as e:
            logger.warning("picks rationale cache read: %s", e)

    if not ANTHROPIC_API_KEY:
        return fallback, False

    def _call_claude() -> str:
        import anthropic

        client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=900,
            messages=[{"role": "user", "content": _build_prompt(candidates)}],
        )
        text = ""
        for block in message.content:
            if hasattr(block, "text"):
                text += block.text
        return text.strip()

    try:
        import asyncio

        raw = await asyncio.to_thread(_call_claude)
        parsed = _parse_rationales(raw, symbols)
        result = {sym: parsed.get(sym) or fallback[sym] for sym in symbols}

        if REDIS_URL:
            try:
                r = aioredis.from_url(REDIS_URL, decode_responses=True)
                await r.setex(_cache_key(pick_date), CACHE_TTL, json.dumps(result))
                await r.aclose()
            except Exception as e:
                logger.warning("picks rationale cache write: %s", e)
        return result, True
    except Exception as e:
        logger.warning("picks rationale claude: %s", e)
        return fallback, False
