import hashlib
import logging
import os
from typing import Any

import httpx
import redis.asyncio as aioredis

logger = logging.getLogger(__name__)

HF_API_KEY = os.getenv("HUGGINGFACE_API_KEY", "")
REDIS_URL = os.getenv("UPSTASH_REDIS_URL", "")
HF_MODEL_URL = (
    "https://router.huggingface.co/hf-inference/models/facebook/bart-large-mnli"
)
LEGACY_HF_MODEL_URL = "https://api-inference.huggingface.co/models/facebook/bart-large-mnli"
CACHE_TTL = 7 * 24 * 3600  # 7 days

# Fast local rules when HF is unavailable or ambiguous (description substring match).
_KEYWORD_RULES: list[tuple[list[str], str]] = [
    (["grocery", "groceries", "supermarket", "costco", "walmart", "kroger", "safeway", "trader"], "Groceries"),
    (["pizza", "domino", "dominos", "restaurant", "dining", "cafe", "coffee", "doordash", "uber eats", "grubhub", "mcdonald", "starbucks"], "Dining"),
    (["flight", "airline", "airport", "hotel", "airbnb", "travel", "vacation", "lyft", "uber trip"], "Travel"),
    (["gas", "fuel", "parking", "metro", "bus", "train", "car wash", "auto", "mechanic"], "Transport"),
    (["netflix", "spotify", "movie", "cinema", "game", "concert", "entertainment"], "Entertainment"),
    (["pharmacy", "doctor", "hospital", "dental", "medical", "health", "gym", "fitness"], "Health"),
    (["amazon", "shopping", "clothes", "apparel", "target ", "mall"], "Shopping"),
    (["electric", "water bill", "internet", "wifi", "utility", "phone bill", "verizon", "at&t"], "Utilities"),
    (["tuition", "course", "udemy", "book", "school", "education"], "Education"),
]


def _cache_key(description: str) -> str:
    digest = hashlib.sha256(description.lower().strip().encode()).hexdigest()
    return f"categorize:v2:{digest}"


def _keyword_categorize(description: str, category_names: list[str]) -> str | None:
    """Rule-based categorization from description keywords."""
    text = description.lower()
    available = {name.lower(): name for name in category_names}
    for keywords, category in _KEYWORD_RULES:
        canonical = available.get(category.lower())
        if not canonical:
            continue
        if any(kw in text for kw in keywords):
            return canonical
    return None


def _pick_label(result: dict[str, Any]) -> str | None:
    labels: list[str] = result.get("labels") or []
    if labels:
        return labels[0]
    # Some router responses nest differently
    if isinstance(result, list) and result:
        first = result[0]
        if isinstance(first, dict):
            return first.get("label") or (first.get("labels") or [None])[0]
    return None


async def _call_hf(description: str, category_names: list[str]) -> str | None:
    if not HF_API_KEY:
        logger.warning("HUGGINGFACE_API_KEY not set — skipping HF categorization")
        return None

    payload = {
        "inputs": description,
        "parameters": {"candidate_labels": category_names},
    }
    headers = {"Authorization": f"Bearer {HF_API_KEY}"}

    async with httpx.AsyncClient(timeout=15.0) as client:
        for url in (HF_MODEL_URL, LEGACY_HF_MODEL_URL):
            try:
                response = await client.post(url, headers=headers, json=payload)
                if response.status_code == 503:
                    body = response.json()
                    if "error" in body:
                        logger.info("HF model loading: %s", body.get("error"))
                    continue
                response.raise_for_status()
                result: dict[str, Any] = response.json()
                if isinstance(result, dict) and result.get("error"):
                    logger.warning("HF error response: %s", result["error"])
                    continue
                label = _pick_label(result)
                if label:
                    return label
            except Exception as exc:
                logger.warning("HF categorize failed (%s): %s", url, exc)
    return None


async def categorize_expense(description: str, category_names: list[str]) -> str:
    """
    Classify description against category_names.
    Order: Redis cache → keyword rules → HuggingFace → 'Other'.
    """
    if not category_names:
        return "Other"

    if "Other" not in category_names:
        category_names = list(category_names) + ["Other"]

    normalized = description.strip()
    cache_key = _cache_key(normalized)

    if REDIS_URL:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            cached = await r.get(cache_key)
            await r.aclose()
            if cached:
                match = next((n for n in category_names if n.lower() == cached.lower()), None)
                if match:
                    return match
        except Exception:
            pass

    keyword_hit = _keyword_categorize(normalized, category_names)
    if keyword_hit:
        best = keyword_hit
    else:
        hf_label = await _call_hf(normalized, category_names)
        if hf_label:
            match = next((n for n in category_names if n.lower() == hf_label.lower()), None)
            best = match or hf_label
        else:
            best = "Other"

    if REDIS_URL and best:
        try:
            r = aioredis.from_url(REDIS_URL, decode_responses=True)
            await r.set(cache_key, best, ex=CACHE_TTL)
            await r.aclose()
        except Exception:
            pass

    return best
