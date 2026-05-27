import hashlib
import os
from typing import Any

import httpx
import redis.asyncio as aioredis

HF_API_KEY = os.getenv("HUGGINGFACE_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
HF_MODEL_URL = "https://api-inference.huggingface.co/models/facebook/bart-large-mnli"
CACHE_TTL = 7 * 24 * 3600  # 7 days


def _cache_key(description: str) -> str:
    digest = hashlib.sha256(description.lower().encode()).hexdigest()
    return f"categorize:{digest}"


async def categorize_expense(description: str, category_names: list[str]) -> str:
    """
    Zero-shot classify description against category_names using HuggingFace bart-large-mnli.
    Caches result in Redis for 7 days. Falls back to 'Other' on any failure.
    """
    if "Other" not in category_names:
        category_names = list(category_names) + ["Other"]

    cache_key = _cache_key(description)

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            cached = await r.get(cache_key)
            await r.aclose()
            if cached and cached in category_names:
                return cached
        except Exception:
            pass

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                HF_MODEL_URL,
                headers={"Authorization": f"Bearer {HF_API_KEY}"},
                json={
                    "inputs": description,
                    "parameters": {"candidate_labels": category_names},
                },
            )
            response.raise_for_status()
            result: dict[str, Any] = response.json()
            labels: list[str] = result.get("labels", [])
            best = labels[0] if labels else "Other"
    except Exception:
        best = "Other"

    if REDIS_URL and best:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            await r.set(cache_key, best, ex=CACHE_TTL)
            await r.aclose()
        except Exception:
            pass

    return best
