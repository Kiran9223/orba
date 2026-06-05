"""Monthly money date plan — one per couple per calendar month."""

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.couple_money_date_context import build_couple_money_date_context
from app.ai.money_date_planner import (
    generate_money_date_agenda,
    plan_to_sections_json,
    sections_from_json,
)
from app.models.couple_money_date import CoupleMoneyDatePlan
from app.schemas.couple_money_date import (
    MoneyDatePlanResponse,
    MoneyDateSection,
    MoneyDateStatusResponse,
)
from app.services.couple_service import STATUS_ACTIVE, _get_membership


def _current_period() -> tuple[int, int]:
    now = datetime.now(timezone.utc)
    return now.year, now.month


def _plan_to_response(row: CoupleMoneyDatePlan) -> MoneyDatePlanResponse:
    sections_raw = sections_from_json(row.sections_json)
    sections = [
        MoneyDateSection(
            title=s.get("title", "Section"),
            minutes=int(s.get("minutes", 10)),
            intro=s.get("intro", ""),
            talking_points=s.get("talking_points") or [],
            activity=s.get("activity"),
        )
        for s in sections_raw
    ]
    return MoneyDatePlanResponse(
        id=row.id,
        couple_id=row.couple_id,
        month=row.plan_month,
        year=row.plan_year,
        title=row.title,
        estimated_minutes=row.estimated_minutes,
        sections=sections,
        closing_note=row.closing_note,
        used_claude=row.used_claude,
        generated_at=row.created_at,
    )


async def _get_plan_row(
    db: AsyncSession, couple_id: uuid.UUID, year: int, month: int
) -> CoupleMoneyDatePlan | None:
    result = await db.execute(
        select(CoupleMoneyDatePlan).where(
            CoupleMoneyDatePlan.couple_id == couple_id,
            CoupleMoneyDatePlan.plan_year == year,
            CoupleMoneyDatePlan.plan_month == month,
        )
    )
    return result.scalar_one_or_none()


async def get_money_date_status(
    db: AsyncSession,
    user_id: str,
    month: int | None = None,
    year: int | None = None,
) -> MoneyDateStatusResponse:
    """Return plan for a month if it exists."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    cy, cm = _current_period()
    plan_year = year or cy
    plan_month = month or cm
    row = await _get_plan_row(db, membership.couple_id, plan_year, plan_month)

    can_generate = (
        plan_year == cy
        and plan_month == cm
        and row is None
    )

    return MoneyDateStatusResponse(
        month=plan_month,
        year=plan_year,
        has_plan=row is not None,
        plan=_plan_to_response(row) if row else None,
        can_generate=can_generate,
    )


async def generate_money_date(
    db: AsyncSession, user_id: str
) -> MoneyDatePlanResponse:
    """Generate this month's money date agenda (once per couple per month)."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    plan_year, plan_month = _current_period()
    couple_id = membership.couple_id

    existing = await _get_plan_row(db, couple_id, plan_year, plan_month)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This month's money date is already planned. View it below or check back next month.",
        )

    context = await build_couple_money_date_context(db, user_id)
    plan_dict, used_claude = await generate_money_date_agenda(
        str(couple_id), plan_year, plan_month, context
    )

    title = (plan_dict.get("title") or "Monthly money date").strip()[:200]
    estimated = int(plan_dict.get("estimated_minutes") or 50)
    closing = (plan_dict.get("closing_note") or "").strip() or "Enjoy your money date!"

    row = CoupleMoneyDatePlan(
        couple_id=couple_id,
        plan_year=plan_year,
        plan_month=plan_month,
        title=title,
        estimated_minutes=max(30, min(90, estimated)),
        sections_json=plan_to_sections_json(plan_dict),
        closing_note=closing,
        generated_by_user_id=user_uuid,
        used_claude=used_claude,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(
        couple_id,
        "money_date.generated",
        {"year": plan_year, "month": plan_month},
    )
    return _plan_to_response(row)
