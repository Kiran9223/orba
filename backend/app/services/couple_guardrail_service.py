"""Spending guardrails — threshold alerts for the couple."""

import uuid
from calendar import monthrange
from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.couple_broadcast import broadcast_couple_event
from app.models.couple import CoupleMember
from app.models.couple_guardrail import (
    RULE_COMBINED_MONTHLY,
    RULE_SHARED_MONTHLY,
    VALID_RULE_TYPES,
    CoupleGuardrail,
)
from app.models.expense import Expense
from app.schemas.couple_extras import (
    GuardrailCreate,
    GuardrailStatusResponse,
    GuardrailUpdate,
    default_rule_label,
)
from app.services.couple_service import STATUS_ACTIVE, VISIBILITY_SHARED, _get_membership


def _month_range(month: int, year: int) -> tuple[date, date]:
    last = monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last)


async def _member_ids(db: AsyncSession, couple_id: uuid.UUID) -> list[uuid.UUID]:
    result = await db.execute(
        select(CoupleMember.user_id).where(CoupleMember.couple_id == couple_id)
    )
    return list(result.scalars().all())


async def _combined_spend(
    db: AsyncSession, member_ids: list[uuid.UUID], start: date, end: date
) -> Decimal:
    result = await db.execute(
        select(func.coalesce(func.sum(Expense.amount), Decimal("0"))).where(
            Expense.user_id.in_(member_ids),
            Expense.date >= start,
            Expense.date <= end,
        )
    )
    return result.scalar() or Decimal("0")


async def _shared_spend(
    db: AsyncSession, couple_id: uuid.UUID, start: date, end: date
) -> Decimal:
    result = await db.execute(
        select(func.coalesce(func.sum(Expense.amount), Decimal("0"))).where(
            Expense.couple_id == couple_id,
            Expense.visibility == VISIBILITY_SHARED,
            Expense.date >= start,
            Expense.date <= end,
        )
    )
    return result.scalar() or Decimal("0")


async def _current_for_rule(
    db: AsyncSession,
    couple_id: uuid.UUID,
    rule_type: str,
    month: int,
    year: int,
) -> Decimal:
    start, end = _month_range(month, year)
    if rule_type == RULE_SHARED_MONTHLY:
        return await _shared_spend(db, couple_id, start, end)
    members = await _member_ids(db, couple_id)
    return await _combined_spend(db, members, start, end)


def _status_row(
    row: CoupleGuardrail, current: Decimal, was_triggered_before: bool | None = None
) -> GuardrailStatusResponse:
    threshold = row.threshold_amount
    pct = float(current / threshold * 100) if threshold > 0 else 0.0
    triggered = current >= threshold
    label = row.label or default_rule_label(row.rule_type)
    return GuardrailStatusResponse(
        id=row.id,
        rule_type=row.rule_type,
        rule_label=label,
        threshold_amount=threshold,
        current_amount=current,
        percent_used=round(min(999.0, pct), 1),
        is_triggered=triggered,
        is_active=row.is_active,
        created_at=row.created_at,
    )


async def list_guardrails(db: AsyncSession, user_id: str) -> list[GuardrailStatusResponse]:
    """Return guardrails with live spend vs threshold for the current month."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    now = datetime.now(timezone.utc)
    couple_id = membership.couple_id
    result = await db.execute(
        select(CoupleGuardrail)
        .where(CoupleGuardrail.couple_id == couple_id)
        .order_by(CoupleGuardrail.created_at.desc())
    )
    rows = result.scalars().all()
    out: list[GuardrailStatusResponse] = []

    for row in rows:
        if not row.is_active:
            out.append(_status_row(row, Decimal("0")))
            continue
        current = await _current_for_rule(
            db, couple_id, row.rule_type, now.month, now.year
        )
        out.append(_status_row(row, current))

    return out


async def notify_if_guardrails_triggered(db: AsyncSession, couple_id: uuid.UUID) -> None:
    """After spending changes, push WS alerts for any guardrails now over threshold."""
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(CoupleGuardrail).where(
            CoupleGuardrail.couple_id == couple_id,
            CoupleGuardrail.is_active.is_(True),
        )
    )
    for row in result.scalars().all():
        current = await _current_for_rule(
            db, couple_id, row.rule_type, now.month, now.year
        )
        status_row = _status_row(row, current)
        if status_row.is_triggered:
            await broadcast_couple_event(
                couple_id,
                "guardrail.triggered",
                {
                    "guardrail_id": str(status_row.id),
                    "rule_label": status_row.rule_label,
                    "current_amount": float(status_row.current_amount),
                    "threshold_amount": float(status_row.threshold_amount),
                },
            )


async def create_guardrail(
    db: AsyncSession, user_id: str, data: GuardrailCreate
) -> GuardrailStatusResponse:
    """Add a spending guardrail for the couple."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    if data.rule_type not in VALID_RULE_TYPES:
        raise HTTPException(status_code=400, detail="Invalid rule_type")

    row = CoupleGuardrail(
        couple_id=membership.couple_id,
        created_by_user_id=user_uuid,
        rule_type=data.rule_type,
        threshold_amount=data.threshold_amount,
        label=data.label,
    )
    db.add(row)
    await db.commit()
    await db.refresh(row)

    now = datetime.now(timezone.utc)
    current = await _current_for_rule(
        db, membership.couple_id, row.rule_type, now.month, now.year
    )
    status_row = _status_row(row, current)
    await broadcast_couple_event(
        membership.couple_id,
        "guardrail.updated",
        {"guardrail_id": str(row.id)},
    )
    return status_row


async def update_guardrail(
    db: AsyncSession, user_id: str, guardrail_id: uuid.UUID, data: GuardrailUpdate
) -> GuardrailStatusResponse:
    """Update threshold, label, or active flag."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    result = await db.execute(
        select(CoupleGuardrail).where(
            CoupleGuardrail.id == guardrail_id,
            CoupleGuardrail.couple_id == membership.couple_id,
        )
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Guardrail not found")

    if data.threshold_amount is not None:
        if data.threshold_amount <= 0:
            raise HTTPException(status_code=400, detail="threshold_amount must be positive")
        row.threshold_amount = data.threshold_amount
    if data.label is not None:
        row.label = data.label
    if data.is_active is not None:
        row.is_active = data.is_active

    await db.commit()
    await db.refresh(row)

    now = datetime.now(timezone.utc)
    current = await _current_for_rule(
        db, membership.couple_id, row.rule_type, now.month, now.year
    )
    status_row = _status_row(row, current)
    await broadcast_couple_event(
        membership.couple_id,
        "guardrail.updated",
        {"guardrail_id": str(row.id)},
    )
    return status_row


async def delete_guardrail(
    db: AsyncSession, user_id: str, guardrail_id: uuid.UUID
) -> None:
    """Remove a guardrail."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    result = await db.execute(
        select(CoupleGuardrail).where(
            CoupleGuardrail.id == guardrail_id,
            CoupleGuardrail.couple_id == membership.couple_id,
        )
    )
    row = result.scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Guardrail not found")

    await db.delete(row)
    await db.commit()
    await broadcast_couple_event(
        membership.couple_id,
        "guardrail.updated",
        {"guardrail_id": str(guardrail_id), "deleted": True},
    )
