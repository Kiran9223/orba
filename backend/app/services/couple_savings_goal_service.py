"""CRUD for shared couple savings goals."""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.couple import CoupleMember
from app.models.couple_savings_goal import (
    GOAL_STATUS_ACTIVE,
    GOAL_STATUS_COMPLETED,
    CoupleSavingsGoal,
)
from app.models.user import User
from app.schemas.couple_savings_goal import (
    SavingsGoalContribute,
    SavingsGoalCreate,
    SavingsGoalResponse,
    SavingsGoalUpdate,
)
from app.services.couple_service import STATUS_ACTIVE, _get_membership


def _progress_percent(saved: Decimal, target: Decimal) -> float:
    if target <= 0:
        return 0.0
    return round(min(100.0, float(saved / target) * 100.0), 1)


async def _require_active_couple(
    db: AsyncSession, user_id: str
) -> tuple[uuid.UUID, CoupleMember]:
    """Ensure the user is in an active couple; return couple id and membership."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")
    return membership.couple_id, membership


async def _get_goal_for_couple(
    db: AsyncSession, couple_id: uuid.UUID, goal_id: uuid.UUID
) -> CoupleSavingsGoal:
    result = await db.execute(
        select(CoupleSavingsGoal).where(
            CoupleSavingsGoal.id == goal_id,
            CoupleSavingsGoal.couple_id == couple_id,
        )
    )
    goal = result.scalar_one_or_none()
    if goal is None:
        raise HTTPException(status_code=404, detail="Savings goal not found")
    return goal


async def _to_response(db: AsyncSession, goal: CoupleSavingsGoal) -> SavingsGoalResponse:
    user = await db.get(User, goal.created_by_user_id)
    name = user.full_name if user else "Partner"
    return SavingsGoalResponse(
        id=goal.id,
        couple_id=goal.couple_id,
        title=goal.title,
        target_amount=goal.target_amount,
        saved_amount=goal.saved_amount,
        target_date=goal.target_date,
        status=goal.status,
        progress_percent=_progress_percent(goal.saved_amount, goal.target_amount),
        created_by_user_id=goal.created_by_user_id,
        created_by_name=name,
        completed_at=goal.completed_at,
        created_at=goal.created_at,
        updated_at=goal.updated_at,
    )


def _maybe_complete(goal: CoupleSavingsGoal) -> None:
    """Mark goal completed when saved amount reaches target."""
    if goal.saved_amount >= goal.target_amount and goal.status == GOAL_STATUS_ACTIVE:
        goal.status = GOAL_STATUS_COMPLETED
        goal.completed_at = datetime.now(timezone.utc)


async def list_goals(db: AsyncSession, user_id: str) -> list[SavingsGoalResponse]:
    """List savings goals for the user's active couple."""
    couple_id, _ = await _require_active_couple(db, user_id)
    result = await db.execute(
        select(CoupleSavingsGoal)
        .where(CoupleSavingsGoal.couple_id == couple_id)
        .order_by(
            CoupleSavingsGoal.status.asc(),
            CoupleSavingsGoal.updated_at.desc(),
        )
    )
    goals = result.scalars().all()
    return [await _to_response(db, g) for g in goals]


async def create_goal(
    db: AsyncSession, user_id: str, data: SavingsGoalCreate
) -> SavingsGoalResponse:
    """Create a shared savings goal for the couple."""
    couple_id, membership = await _require_active_couple(db, user_id)
    goal = CoupleSavingsGoal(
        couple_id=couple_id,
        created_by_user_id=membership.user_id,
        title=data.title.strip(),
        target_amount=data.target_amount,
        saved_amount=Decimal("0"),
        target_date=data.target_date,
        status=GOAL_STATUS_ACTIVE,
    )
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(
        couple_id, "goal.updated", {"goal_id": str(goal.id), "action": "created"}
    )
    return await _to_response(db, goal)


async def update_goal(
    db: AsyncSession, user_id: str, goal_id: uuid.UUID, data: SavingsGoalUpdate
) -> SavingsGoalResponse:
    """Update a savings goal (either partner)."""
    couple_id, _ = await _require_active_couple(db, user_id)
    goal = await _get_goal_for_couple(db, couple_id, goal_id)

    if data.title is not None:
        goal.title = data.title.strip()
    if data.target_amount is not None:
        if data.target_amount <= 0:
            raise HTTPException(status_code=400, detail="target_amount must be positive")
        goal.target_amount = data.target_amount
    if data.saved_amount is not None:
        goal.saved_amount = data.saved_amount
    if data.target_date is not None:
        goal.target_date = data.target_date
    if data.status is not None:
        goal.status = data.status
        if data.status == GOAL_STATUS_COMPLETED:
            goal.completed_at = datetime.now(timezone.utc)
        elif data.status == GOAL_STATUS_ACTIVE:
            goal.completed_at = None

    _maybe_complete(goal)
    await db.commit()
    await db.refresh(goal)
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(
        couple_id, "goal.updated", {"goal_id": str(goal.id), "action": "updated"}
    )
    return await _to_response(db, goal)


async def contribute_to_goal(
    db: AsyncSession, user_id: str, goal_id: uuid.UUID, data: SavingsGoalContribute
) -> SavingsGoalResponse:
    """Add to saved amount toward a goal."""
    couple_id, _ = await _require_active_couple(db, user_id)
    goal = await _get_goal_for_couple(db, couple_id, goal_id)
    if goal.status == GOAL_STATUS_COMPLETED:
        raise HTTPException(status_code=400, detail="Goal is already completed")

    goal.saved_amount = goal.saved_amount + data.amount
    _maybe_complete(goal)
    await db.commit()
    await db.refresh(goal)
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(
        couple_id,
        "goal.updated",
        {"goal_id": str(goal.id), "action": "contributed", "amount": float(data.amount)},
    )
    return await _to_response(db, goal)


async def delete_goal(db: AsyncSession, user_id: str, goal_id: uuid.UUID) -> None:
    """Delete a savings goal."""
    couple_id, _ = await _require_active_couple(db, user_id)
    goal = await _get_goal_for_couple(db, couple_id, goal_id)
    await db.delete(goal)
    await db.commit()
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(
        couple_id, "goal.updated", {"goal_id": str(goal_id), "action": "deleted"}
    )
