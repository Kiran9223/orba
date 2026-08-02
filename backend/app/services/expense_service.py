import uuid
from calendar import monthrange
from datetime import date
from fastapi import HTTPException, status
from sqlalchemy import distinct, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.categorizer import categorize_expense
from app.models.category import Category
from app.models.expense import Expense
from app.schemas.expense import ExpenseCreate, ExpenseResponse, ExpenseUpdate
from app.services.couple_service import VISIBILITY_SHARED, get_active_couple_id
from app.services.payment_method_service import validate_payment_method_id


def _expense_to_response(expense: Expense) -> ExpenseResponse:
    """Map expense ORM row to API response, including payment method labels."""
    pm = expense.payment_method
    return ExpenseResponse.model_validate(expense).model_copy(
        update={
            "payment_method_name": pm.name if pm else None,
            "payment_method_last_four": pm.last_four if pm else None,
        }
    )


def _month_range(month: int, year: int) -> tuple[date, date]:
    last_day = monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


async def create_expense(
    db: AsyncSession, user_id: str, data: ExpenseCreate
) -> ExpenseResponse:
    """Insert a new expense. Auto-categorizes via HuggingFace if category_id is not provided."""
    user_uuid = uuid.UUID(user_id)
    category_id = data.category_id
    ai_categorized = False

    if category_id is None:
        result = await db.execute(
            select(Category).where(
                (Category.user_id == user_uuid) | (Category.user_id.is_(None))
            )
        )
        categories = result.scalars().all()
        category_names = [c.name for c in categories]
        best_name = await categorize_expense(data.description, category_names)
        match = next(
            (c for c in categories if c.name.lower() == best_name.lower()),
            None,
        )
        if match:
            category_id = match.id
            ai_categorized = best_name.lower() != "other"
        elif category_id is None:
            fallback = next((c for c in categories if c.name.lower() == "other"), None)
            if fallback:
                category_id = fallback.id

    visibility = "private"
    couple_id = None
    if data.share_with_partner:
        couple_id = await get_active_couple_id(db, user_id)
        if couple_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Link with a partner before sharing expenses",
            )
        visibility = VISIBILITY_SHARED

    await validate_payment_method_id(db, user_id, data.payment_method_id, allow_inactive=False)

    expense = Expense(
        user_id=user_uuid,
        category_id=category_id,
        payment_method_id=data.payment_method_id,
        amount=data.amount,
        description=data.description,
        note=data.note,
        date=data.date,
        is_recurring=data.is_recurring,
        recurrence_pattern=data.recurrence_pattern,
        ai_categorized=ai_categorized,
        visibility=visibility,
        couple_id=couple_id,
    )
    db.add(expense)
    await db.commit()
    await db.refresh(expense)

    if visibility == VISIBILITY_SHARED and couple_id:
        from app.core.couple_broadcast import broadcast_couple_event
        from app.services.couple_guardrail_service import notify_if_guardrails_triggered

        await broadcast_couple_event(
            couple_id,
            "expense.shared",
            {"expense_id": str(expense.id), "amount": float(expense.amount)},
        )
        await notify_if_guardrails_triggered(db, couple_id)

    return _expense_to_response(expense)


async def get_expenses(
    db: AsyncSession,
    user_id: str,
    month: int,
    year: int,
    category_id: uuid.UUID | None = None,
    payment_method_id: uuid.UUID | None = None,
    without_card: bool = False,
) -> list[ExpenseResponse]:
    """Return expenses for a user filtered by month/year, category, and/or card."""
    user_uuid = uuid.UUID(user_id)
    first, last = _month_range(month, year)
    stmt = (
        select(Expense)
        .where(
            Expense.user_id == user_uuid,
            Expense.date >= first,
            Expense.date <= last,
        )
        .order_by(Expense.date.desc())
    )
    if category_id is not None:
        stmt = stmt.where(Expense.category_id == category_id)
    if payment_method_id is not None:
        stmt = stmt.where(Expense.payment_method_id == payment_method_id)
    elif without_card:
        stmt = stmt.where(Expense.payment_method_id.is_(None))
    result = await db.execute(stmt)
    return [_expense_to_response(e) for e in result.scalars().all()]


async def update_expense(
    db: AsyncSession,
    user_id: str,
    expense_id: uuid.UUID,
    data: ExpenseUpdate,
) -> ExpenseResponse:
    """Update an expense. Raises 404 if not found, 403 if owned by another user."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(select(Expense).where(Expense.id == expense_id))
    expense = result.scalar_one_or_none()
    if expense is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    if expense.user_id != user_uuid:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your expense")

    updates = data.model_dump(exclude_unset=True)
    share = updates.pop("share_with_partner", None)
    if share is not None:
        if share:
            couple_id = await get_active_couple_id(db, user_id)
            if couple_id is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Link with a partner before sharing expenses",
                )
            expense.visibility = VISIBILITY_SHARED
            expense.couple_id = couple_id
        else:
            expense.visibility = "private"
            expense.couple_id = None

    if "payment_method_id" in updates:
        new_pm = updates["payment_method_id"]
        allow_inactive = new_pm is not None and new_pm == expense.payment_method_id
        await validate_payment_method_id(
            db, user_id, new_pm, allow_inactive=allow_inactive
        )

    for field, value in updates.items():
        setattr(expense, field, value)

    await db.commit()
    await db.refresh(expense)

    if expense.visibility == VISIBILITY_SHARED and expense.couple_id:
        from app.core.couple_broadcast import broadcast_couple_event
        from app.services.couple_guardrail_service import notify_if_guardrails_triggered

        await broadcast_couple_event(
            expense.couple_id,
            "expense.shared",
            {"expense_id": str(expense.id), "amount": float(expense.amount)},
        )
        await notify_if_guardrails_triggered(db, expense.couple_id)

    return _expense_to_response(expense)


async def delete_expense(
    db: AsyncSession, user_id: str, expense_id: uuid.UUID
) -> None:
    """Hard-delete an expense. Raises 404 if not found, 403 if owned by another user."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(select(Expense).where(Expense.id == expense_id))
    expense = result.scalar_one_or_none()
    if expense is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    if expense.user_id != user_uuid:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your expense")
    await db.delete(expense)
    await db.commit()


async def detect_recurring(
    db: AsyncSession, user_id: str
) -> list[ExpenseResponse]:
    """
    Find expenses whose description appears in 2+ distinct calendar months and
    mark them is_recurring=True. Returns all flagged expenses.
    """
    user_uuid = uuid.UUID(user_id)
    recurring_desc_stmt = (
        select(Expense.description)
        .where(Expense.user_id == user_uuid)
        .group_by(Expense.description)
        .having(func.count(distinct(func.date_trunc("month", Expense.date))) >= 2)
    )
    result = await db.execute(recurring_desc_stmt)
    recurring_descriptions = [row[0] for row in result.all()]

    if not recurring_descriptions:
        return []

    await db.execute(
        update(Expense)
        .where(
            Expense.user_id == user_uuid,
            Expense.description.in_(recurring_descriptions),
        )
        .values(is_recurring=True)
    )
    await db.commit()

    flagged = await db.execute(
        select(Expense).where(
            Expense.user_id == user_uuid,
            Expense.description.in_(recurring_descriptions),
        )
    )
    return [_expense_to_response(e) for e in flagged.scalars().all()]
