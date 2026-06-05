"""Detect and store couple milestones; celebrate progress together."""

import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.couple_broadcast import broadcast_couple_event
from app.models.couple_money_date import CoupleMoneyDatePlan
from app.models.couple_milestone import CoupleMilestone
from app.models.couple_savings_goal import CoupleSavingsGoal
from app.models.expense import Expense
from app.schemas.couple_extras import MilestoneResponse
from app.services.couple_service import STATUS_ACTIVE, VISIBILITY_SHARED, _get_membership


async def _existing_keys(db: AsyncSession, couple_id: uuid.UUID) -> set[str]:
    result = await db.execute(
        select(CoupleMilestone.milestone_key).where(CoupleMilestone.couple_id == couple_id)
    )
    return set(result.scalars().all())


async def _unlock(
    db: AsyncSession,
    couple_id: uuid.UUID,
    key: str,
    title: str,
    description: str,
    emoji: str,
    existing: set[str],
) -> CoupleMilestone | None:
    if key in existing:
        return None
    row = CoupleMilestone(
        couple_id=couple_id,
        milestone_key=key,
        title=title,
        description=description,
        emoji=emoji,
    )
    db.add(row)
    existing.add(key)
    return row


async def sync_milestones(db: AsyncSession, user_id: str) -> list[MilestoneResponse]:
    """
    Scan couple activity and unlock any new milestones.
    Returns all milestones for the couple, newest first.
    """
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    couple_id = membership.couple_id
    existing = await _existing_keys(db, couple_id)
    new_rows: list[CoupleMilestone] = []

    row = await _unlock(
        db,
        couple_id,
        "linked",
        "Officially linked",
        "You and your partner connected in Orba couple mode.",
        "💜",
        existing,
    )
    if row:
        new_rows.append(row)

    shared_count = await db.execute(
        select(func.count())
        .select_from(Expense)
        .where(
            Expense.couple_id == couple_id,
            Expense.visibility == VISIBILITY_SHARED,
        )
    )
    if (shared_count.scalar() or 0) > 0:
        row = await _unlock(
            db,
            couple_id,
            "first_shared_expense",
            "First shared expense",
            "You started tracking spending together.",
            "🧾",
            existing,
        )
        if row:
            new_rows.append(row)

    goals_result = await db.execute(
        select(CoupleSavingsGoal).where(CoupleSavingsGoal.couple_id == couple_id)
    )
    goals = goals_result.scalars().all()
    if goals:
        row = await _unlock(
            db,
            couple_id,
            "first_savings_goal",
            "First savings goal",
            "You set a shared target to save toward together.",
            "🎯",
            existing,
        )
        if row:
            new_rows.append(row)

    for g in goals:
        if g.target_amount <= 0:
            continue
        pct = float(g.saved_amount) / float(g.target_amount) * 100
        gid = str(g.id)
        if pct >= 50:
            row = await _unlock(
                db,
                couple_id,
                f"goal_half_{gid}",
                f"Halfway: {g.title}",
                "You're past the halfway mark on a shared goal.",
                "⭐",
                existing,
            )
            if row:
                new_rows.append(row)
        if g.status == "completed" or pct >= 100:
            row = await _unlock(
                db,
                couple_id,
                f"goal_complete_{gid}",
                f"Goal reached: {g.title}",
                "You hit a shared savings target — time to celebrate!",
                "🏆",
                existing,
            )
            if row:
                new_rows.append(row)

    md_result = await db.execute(
        select(CoupleMoneyDatePlan).where(CoupleMoneyDatePlan.couple_id == couple_id)
    )
    for plan in md_result.scalars().all():
        key = f"money_date_{plan.plan_year}_{plan.plan_month:02d}"
        month_name = datetime(plan.plan_year, plan.plan_month, 1).strftime("%B")
        row = await _unlock(
            db,
            couple_id,
            key,
            f"{month_name} money date",
            "You planned a monthly money conversation together.",
            "📅",
            existing,
        )
        if row:
            new_rows.append(row)

    if new_rows:
        await db.commit()
        for row in new_rows:
            await broadcast_couple_event(
                couple_id,
                "milestone.unlocked",
                {
                    "milestone_key": row.milestone_key,
                    "title": row.title,
                    "emoji": row.emoji,
                },
            )

    result = await db.execute(
        select(CoupleMilestone)
        .where(CoupleMilestone.couple_id == couple_id)
        .order_by(CoupleMilestone.unlocked_at.desc())
    )
    return [MilestoneResponse.model_validate(m) for m in result.scalars().all()]


