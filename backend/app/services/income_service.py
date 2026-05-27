import uuid
from calendar import monthrange
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.income import Income
from app.schemas.income import IncomeCreate, IncomeResponse


def _month_range(month: int, year: int) -> tuple[date, date]:
    last_day = monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


async def create_income(
    db: AsyncSession, user_id: str, data: IncomeCreate
) -> IncomeResponse:
    """Insert a new income record."""
    user_uuid = uuid.UUID(user_id)
    income = Income(
        user_id=user_uuid,
        amount=data.amount,
        source=data.source,
        date=data.date,
        is_recurring=data.is_recurring,
        recurrence_pattern=data.recurrence_pattern,
    )
    db.add(income)
    await db.commit()
    await db.refresh(income)
    return IncomeResponse.model_validate(income)


async def get_income(
    db: AsyncSession, user_id: str, month: int, year: int
) -> list[IncomeResponse]:
    """Return income records for a user filtered by month/year, ordered by date DESC."""
    user_uuid = uuid.UUID(user_id)
    first, last = _month_range(month, year)
    result = await db.execute(
        select(Income)
        .where(
            Income.user_id == user_uuid,
            Income.date >= first,
            Income.date <= last,
        )
        .order_by(Income.date.desc())
    )
    return [IncomeResponse.model_validate(i) for i in result.scalars().all()]


async def delete_income(
    db: AsyncSession, user_id: str, income_id: uuid.UUID
) -> None:
    """Hard-delete an income record. Raises 404 if not found, 403 if owned by another user."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(select(Income).where(Income.id == income_id))
    income = result.scalar_one_or_none()
    if income is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Income not found")
    if income.user_id != user_uuid:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your income record")
    await db.delete(income)
    await db.commit()
