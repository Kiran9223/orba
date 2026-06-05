"""Claude monthly money date agenda — cached 30 days per couple+month."""

import json
import logging
import os
from datetime import datetime, timezone

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
CACHE_TTL = 30 * 24 * 3600
MODEL = "claude-sonnet-4-20250514"


def _cache_key(couple_id: str, year: int, month: int) -> str:
    return f"money_date:{couple_id}:{year}-{month:02d}"


def _build_prompt(context: str, month: int, year: int) -> str:
    month_name = datetime(year, month, 1).strftime("%B")
    return f"""You are Orba, helping a couple plan a warm monthly "money date" — 
a dedicated ~45–60 minute conversation about finances together (not a lecture).

Use their real data below. Month: {month_name} {year}.

COUPLE DATA:
{context}

Return ONLY valid JSON (no markdown fences):
{{
  "title": "short catchy title for this month's date",
  "estimated_minutes": 50,
  "sections": [
    {{
      "title": "section name",
      "minutes": 10,
      "intro": "1-2 sentences setting the tone",
      "talking_points": ["question or topic", "..."],
      "activity": "optional concrete 5-min exercise"
    }}
  ],
  "closing_note": "encouraging wrap-up"
}}

Rules:
- Exactly 4–5 sections covering: check-in, review the month, shared goals, one forward-looking decision, celebration/wins.
- talking_points: 2–4 per section, phrased as conversation starters not commands.
- Reference specific numbers from their data when available.
- Warm, non-judgmental tone. Not financial advice."""


def _parse_plan(raw: str) -> dict | None:
    text = raw.strip()
    try:
        start = text.find("{")
        end = text.rfind("}") + 1
        if start >= 0 and end > start:
            return json.loads(text[start:end])
    except json.JSONDecodeError:
        pass
    return None


def _fallback_plan(context: str, month: int, year: int) -> dict:
    """Rule-based agenda when Claude is unavailable."""
    month_name = datetime(year, month, 1).strftime("%B")
    return {
        "title": f"{month_name} money date",
        "estimated_minutes": 50,
        "sections": [
            {
                "title": "Warm-up check-in",
                "minutes": 10,
                "intro": "Start light — money dates work best when you feel like teammates.",
                "talking_points": [
                    "What's one money win from this month, big or small?",
                    "Anything about finances that's been on your mind?",
                ],
                "activity": "Each share one word describing how money felt this month.",
            },
            {
                "title": "Review the month",
                "minutes": 15,
                "intro": "Look at spending and cashflow together using your Orba summaries.",
                "talking_points": [
                    "Which categories surprised us?",
                    "Did our spending match what we cared about?",
                ],
                "activity": "Pick one category to watch together next month.",
            },
            {
                "title": "Shared goals",
                "minutes": 15,
                "intro": "Align on savings goals and what you're building toward.",
                "talking_points": [
                    "How are we progressing on shared savings goals?",
                    "Do we need to adjust any target or timeline?",
                ],
                "activity": "Agree on one small contribution each can make this week.",
            },
            {
                "title": "One decision forward",
                "minutes": 10,
                "intro": "End with a single clear next step — not a full budget overhaul.",
                "talking_points": [
                    "What's one decision we can make tonight?",
                    "Who will follow up and by when?",
                ],
                "activity": None,
            },
        ],
        "closing_note": (
            f"You're building habits together. Small consistent money dates in {month_name} "
            "beat perfect spreadsheets. See you next month."
        ),
    }


async def generate_money_date_agenda(
    couple_id: str,
    year: int,
    month: int,
    context: str,
) -> tuple[dict, bool]:
    """
    Return parsed plan dict and whether Claude was used.
    Checks Redis cache first; does not write DB (service layer does).
    """
    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            cached = await r.get(_cache_key(couple_id, year, month))
            await r.aclose()
            if cached:
                return json.loads(cached), True
        except Exception as e:
            logger.warning("money date cache read: %s", e)

    if not ANTHROPIC_API_KEY:
        plan = _fallback_plan(context, month, year)
        return plan, False

    def _call_claude() -> str:
        import anthropic

        client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        message = client.messages.create(
            model=MODEL,
            max_tokens=1200,
            messages=[{"role": "user", "content": _build_prompt(context, month, year)}],
        )
        text = ""
        for block in message.content:
            if hasattr(block, "text"):
                text += block.text
        return text.strip()

    try:
        import asyncio

        raw = await asyncio.to_thread(_call_claude)
        plan = _parse_plan(raw)
        if not plan or "sections" not in plan:
            plan = _fallback_plan(context, month, year)
            used_claude = False
        else:
            used_claude = True
    except Exception as e:
        logger.warning("money date claude: %s", e)
        plan = _fallback_plan(context, month, year)
        used_claude = False

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            await r.setex(
                _cache_key(couple_id, year, month),
                CACHE_TTL,
                json.dumps(plan),
            )
            await r.aclose()
        except Exception as e:
            logger.warning("money date cache write: %s", e)

    return plan, used_claude


def plan_to_sections_json(plan: dict) -> str:
    """Serialize sections for DB storage."""
    return json.dumps(plan.get("sections", []))


def sections_from_json(raw: str) -> list[dict]:
    try:
        data = json.loads(raw)
        return data if isinstance(data, list) else []
    except json.JSONDecodeError:
        return []
