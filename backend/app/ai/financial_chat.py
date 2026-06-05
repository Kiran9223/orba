"""Claude financial Q&A with portfolio context — 10 calls/day per user."""

import json
import logging
import os
from collections.abc import AsyncIterator
from datetime import datetime, timezone

import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
DAILY_LIMIT = 10
MODEL = "claude-sonnet-4-20250514"
MAX_HISTORY = 12


def _count_key(user_id: str) -> str:
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return f"chat:count:{user_id}:{day}"


async def get_calls_remaining(user_id: str) -> int:
    """Return how many Claude chat calls the user has left today."""
    if not REDIS_URL:
        return DAILY_LIMIT
    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        raw = await r.get(_count_key(user_id))
        await r.aclose()
        used = int(raw) if raw else 0
        return max(0, DAILY_LIMIT - used)
    except Exception as e:
        logger.warning("chat count read: %s", e)
        return DAILY_LIMIT


async def _ensure_can_call(user_id: str) -> None:
    if not ANTHROPIC_API_KEY:
        raise ValueError("Financial chat is not configured (missing ANTHROPIC_API_KEY)")
    remaining = await get_calls_remaining(user_id)
    if remaining <= 0:
        raise ValueError(f"Daily chat limit reached ({DAILY_LIMIT} messages per day)")


async def consume_call(user_id: str) -> int:
    """Increment daily usage and return calls remaining after this call."""
    await _ensure_can_call(user_id)

    if not REDIS_URL:
        return DAILY_LIMIT - 1

    try:
        r = aioredis.from_url(REDIS_URL, decode_responses=True)
        key = _count_key(user_id)
        used = await r.incr(key)
        if used == 1:
            await r.expire(key, 86400 * 2)
        await r.aclose()
        return max(0, DAILY_LIMIT - used)
    except Exception as e:
        logger.warning("chat count write: %s", e)
        return DAILY_LIMIT - 1


def _system_prompt(context: str) -> str:
    return f"""You are Orba, a friendly financial wellness assistant inside a personal finance app.
Use the user's real data below when answering. Be concise (under 200 words unless they ask for detail).
Use plain text only — no markdown, no # headers, no ** or * or - bullet lines.
Use short paragraphs separated by blank lines. Numbered lists like "1." are OK.
If data is missing, say so and give general guidance.
This is not financial advice; encourage professional advice for major decisions.

USER DATA:
{context}"""


def _history_messages(history: list[tuple[str, str]], user_message: str) -> list[dict]:
    msgs: list[dict] = []
    for role, content in history[-MAX_HISTORY:]:
        msgs.append({"role": role, "content": content})
    msgs.append({"role": "user", "content": user_message})
    return msgs


def _complete_sync(system: str, messages: list[dict]) -> str:
    import anthropic

    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=MODEL,
        max_tokens=800,
        system=system,
        messages=messages,
    )
    text = ""
    for block in response.content:
        if hasattr(block, "text"):
            text += block.text
    return text.strip() or "I couldn't generate a response. Please try again."


async def complete_chat(
    user_id: str,
    context: str,
    history: list[tuple[str, str]],
    user_message: str,
) -> tuple[str, int]:
    """Run one chat turn; returns (assistant_text, calls_remaining)."""
    remaining = await consume_call(user_id)
    import asyncio

    system = _system_prompt(context)
    messages = _history_messages(history, user_message)
    text = await asyncio.to_thread(_complete_sync, system, messages)
    return text, remaining


async def stream_chat(
    user_id: str,
    context: str,
    history: list[tuple[str, str]],
    user_message: str,
) -> AsyncIterator[str]:
    """Stream NDJSON lines: meta, token chunks, done."""
    remaining = await consume_call(user_id)
    yield json.dumps({"type": "meta", "calls_remaining": remaining}) + "\n"

    import anthropic

    system = _system_prompt(context)
    messages = _history_messages(history, user_message)
    client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY)

    async with client.messages.stream(
        model=MODEL,
        max_tokens=800,
        system=system,
        messages=messages,
    ) as stream:
        async for text in stream.text_stream:
            yield json.dumps({"type": "token", "text": text}) + "\n"

    yield json.dumps({"type": "done"}) + "\n"
