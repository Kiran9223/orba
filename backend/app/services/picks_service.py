"""Daily picks — screener, persistence, history, accuracy."""

import logging
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.ai.picks_rationale import generate_pick_rationales
from app.models.daily_pick import DailyPick, DailyPickBatch
from app.schemas.picks import DailyPickItem, DailyPicksHistoryResponse, DailyPicksResponse
from app.services.market_data.adapter import get_quote
from app.services.market_data.screener import run_screener
from app.services.picks_summary import build_why_summary

logger = logging.getLogger(__name__)


def _utc_today() -> date:
    return datetime.now(timezone.utc).date()


def _pick_to_schema(pick: DailyPick) -> DailyPickItem:
    price = float(pick.price_at_pick) if pick.price_at_pick is not None else None
    why = pick.why_summary or build_why_summary(
        pick.rank,
        pick.score,
        pick.pe_ratio,
        pick.momentum_pct,
        pick.sector,
    )
    return DailyPickItem(
        symbol=pick.symbol,
        company_name=pick.company_name,
        sector=pick.sector,
        rank=pick.rank,
        score=pick.score,
        price_at_pick=price,
        pe_ratio=pick.pe_ratio,
        momentum_pct=pick.momentum_pct,
        why_summary=why,
        rationale=pick.rationale,
        return_since_pick_pct=pick.return_since_pick_pct,
    )


def _batch_to_response(batch: DailyPickBatch, ai_rationale: bool = False) -> DailyPicksResponse:
    return DailyPicksResponse(
        pick_date=batch.pick_date,
        picks=[_pick_to_schema(p) for p in batch.picks],
        generated_at=batch.created_at,
        ai_rationale=ai_rationale,
    )


async def _refresh_returns(db: AsyncSession, batch: DailyPickBatch) -> None:
    """Update stored return % for past picks when we have price_at_pick."""
    today = _utc_today()
    if batch.pick_date >= today:
        return
    changed = False
    for pick in batch.picks:
        if pick.price_at_pick is None or float(pick.price_at_pick) <= 0:
            continue
        if pick.return_since_pick_pct is not None and pick.return_computed_at:
            age = datetime.now(timezone.utc) - pick.return_computed_at
            if age < timedelta(hours=12):
                continue
        try:
            quote = await get_quote(pick.symbol)
            base = float(pick.price_at_pick)
            ret = ((quote.price - base) / base) * 100.0
            pick.return_since_pick_pct = round(ret, 2)
            pick.return_computed_at = datetime.now(timezone.utc)
            changed = True
        except Exception as e:
            logger.debug("return calc %s: %s", pick.symbol, e)
    if changed:
        await db.commit()


async def get_or_create_today(db: AsyncSession) -> DailyPicksResponse:
    """Return today's top 5 picks, generating batch + rationales on first request."""
    today = _utc_today()
    result = await db.execute(
        select(DailyPickBatch)
        .where(DailyPickBatch.pick_date == today)
        .options(selectinload(DailyPickBatch.picks))
    )
    batch = result.scalar_one_or_none()
    if batch and batch.picks:
        has_ai = any(p.rationale and len(p.rationale) > 40 for p in batch.picks)
        return _batch_to_response(batch, ai_rationale=has_ai)

    candidates = await run_screener(limit=5)
    if not candidates:
        return DailyPicksResponse(
            pick_date=today,
            picks=[],
            generated_at=datetime.now(timezone.utc),
            ai_rationale=False,
        )

    rationales, ai_used = await generate_pick_rationales(today, candidates)

    if batch is None:
        batch = DailyPickBatch(pick_date=today)
        db.add(batch)
        await db.flush()

    for rank, cand in enumerate(candidates, start=1):
        pick = DailyPick(
            batch_id=batch.id,
            rank=rank,
            symbol=cand.symbol,
            company_name=cand.company_name,
            sector=cand.sector,
            score=cand.score,
            price_at_pick=cand.price,
            pe_ratio=cand.pe_ratio,
            momentum_pct=cand.momentum_pct,
            why_summary=build_why_summary(
                rank,
                cand.score,
                cand.pe_ratio,
                cand.momentum_pct,
                cand.sector,
            ),
            rationale=rationales.get(cand.symbol),
        )
        db.add(pick)

    await db.commit()
    result = await db.execute(
        select(DailyPickBatch)
        .where(DailyPickBatch.id == batch.id)
        .options(selectinload(DailyPickBatch.picks))
    )
    batch = result.scalar_one()
    return _batch_to_response(batch, ai_rationale=ai_used)


async def get_batch_for_date(db: AsyncSession, pick_date: date) -> DailyPicksResponse | None:
    """Return a saved picks batch for a calendar day, or None if that day was never generated."""
    result = await db.execute(
        select(DailyPickBatch)
        .where(DailyPickBatch.pick_date == pick_date)
        .options(selectinload(DailyPickBatch.picks))
    )
    batch = result.scalar_one_or_none()
    if batch is None or not batch.picks:
        return None
    if pick_date < _utc_today():
        await _refresh_returns(db, batch)
        await db.refresh(batch, ["picks"])
    has_ai = any(p.rationale and len(p.rationale) > 40 for p in batch.picks)
    return _batch_to_response(batch, ai_rationale=has_ai)


async def get_history(db: AsyncSession, days: int = 30) -> DailyPicksHistoryResponse:
    """Past pick batches with accuracy returns for older days."""
    days = max(1, min(days, 90))
    cutoff = _utc_today() - timedelta(days=days)
    result = await db.execute(
        select(DailyPickBatch)
        .where(DailyPickBatch.pick_date >= cutoff)
        .options(selectinload(DailyPickBatch.picks))
        .order_by(DailyPickBatch.pick_date.desc())
    )
    batches = list(result.scalars().all())
    out: list[DailyPicksResponse] = []
    for batch in batches:
        if batch.pick_date < _utc_today():
            await _refresh_returns(db, batch)
            await db.refresh(batch, ["picks"])
        out.append(_batch_to_response(batch))
    return DailyPicksHistoryResponse(batches=out)
