import uuid
from calendar import monthrange
from datetime import date
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.budget import Budget
from app.models.category import Category
from app.models.expense import Expense
from app.schemas.budget import BudgetCreate, BudgetResponse, BudgetStatusResponse


def _month_range(month: int, year: int) -> tuple[date, date]:
    last_day = monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


async def create_budget(
    db: AsyncSession, user_id: str, data: BudgetCreate
) -> BudgetResponse:
    """
    Upsert a budget. If a budget for (user_id, category_id, period) already
    exists, update amount_limit; otherwise insert a new row.
    """
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(Budget).where(
            Budget.user_id == user_uuid,
            Budget.category_id == data.category_id,
            Budget.period == data.period,
        )
    )
    budget = result.scalar_one_or_none()

    if budget:
        budget.amount_limit = data.amount_limit
    else:
        budget = Budget(
            user_id=user_uuid,
            category_id=data.category_id,
            amount_limit=data.amount_limit,
            period=data.period,
        )
        db.add(budget)

    await db.commit()
    await db.refresh(budget)
    return BudgetResponse.model_validate(budget)


async def get_budget_status(
    db: AsyncSession, user_id: str, month: int, year: int
) -> list[BudgetStatusResponse]:
    """
    Return each budget for the user with live spending totals for the given
    calendar month. Computes amount_spent, percentage_used, and is_over_budget.
    """
    user_uuid = uuid.UUID(user_id)
    first, last = _month_range(month, year)

    budgets_result = await db.execute(
        select(Budget).where(Budget.user_id == user_uuid)
    )
    budgets = budgets_result.scalars().all()

    statuses: list[BudgetStatusResponse] = []
    for budget in budgets:
        cat_result = await db.execute(
            select(Category).where(Category.id == budget.category_id)
        )
        category = cat_result.scalar_one_or_none()

        spent_result = await db.execute(
            select(func.coalesce(func.sum(Expense.amount), Decimal("0"))).where(
                Expense.user_id == user_uuid,
                Expense.category_id == budget.category_id,
                Expense.date >= first,
                Expense.date <= last,
            )
        )
        amount_spent: Decimal = spent_result.scalar_one()
        percentage_used = (
            float(amount_spent / budget.amount_limit * 100)
            if budget.amount_limit > 0
            else 0.0
        )
        statuses.append(
            BudgetStatusResponse(
                id=budget.id,
                user_id=budget.user_id,
                category_id=budget.category_id,
                category_name=category.name if category else "Unknown",
                category_icon=category.icon if category else "dots-circle",
                category_color=category.color if category else "#6B6E88",
                amount_limit=budget.amount_limit,
                period=budget.period,
                amount_spent=amount_spent,
                percentage_used=percentage_used,
                is_over_budget=percentage_used > 100,
                created_at=budget.created_at,
                updated_at=budget.updated_at,
            )
        )

    return statuses


async def delete_budget(
    db: AsyncSession, user_id: str, budget_id: uuid.UUID
) -> None:
    """Hard-delete a budget. Raises 404 if not found, 403 if owned by another user."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(select(Budget).where(Budget.id == budget_id))
    budget = result.scalar_one_or_none()
    if budget is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Budget not found")
    if budget.user_id != user_uuid:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your budget")
    await db.delete(budget)
    await db.commit()
