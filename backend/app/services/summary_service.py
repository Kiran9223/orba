import uuid
from calendar import monthrange
from datetime import date
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.category import Category
from app.models.expense import Expense
from app.models.income import Income
from app.schemas.summary import CashflowEntryResponse, CategorySpend, MonthlySummaryResponse


def _month_range(month: int, year: int) -> tuple[date, date]:
    last_day = monthrange(year, month)[1]
    return date(year, month, 1), date(year, month, last_day)


def _prev_month(month: int, year: int) -> tuple[int, int]:
    if month == 1:
        return 12, year - 1
    return month - 1, year


async def _total_spent(
    db: AsyncSession, user_uuid: uuid.UUID, month: int, year: int
) -> Decimal:
    first, last = _month_range(month, year)
    result = await db.execute(
        select(func.coalesce(func.sum(Expense.amount), Decimal("0"))).where(
            Expense.user_id == user_uuid,
            Expense.date >= first,
            Expense.date <= last,
        )
    )
    return result.scalar_one()


async def _total_income(
    db: AsyncSession, user_uuid: uuid.UUID, month: int, year: int
) -> Decimal:
    first, last = _month_range(month, year)
    result = await db.execute(
        select(func.coalesce(func.sum(Income.amount), Decimal("0"))).where(
            Income.user_id == user_uuid,
            Income.date >= first,
            Income.date <= last,
        )
    )
    return result.scalar_one()


async def get_monthly_summary(
    db: AsyncSession, user_id: str, month: int, year: int
) -> MonthlySummaryResponse:
    """
    Return total_spent, total_income, net_cashflow, vs_last_month_pct, and
    a per-category breakdown with name/icon/color/total/percentage for the given month.
    """
    user_uuid = uuid.UUID(user_id)
    first, last = _month_range(month, year)
    total_spent = await _total_spent(db, user_uuid, month, year)
    total_income = await _total_income(db, user_uuid, month, year)
    net_cashflow = total_income - total_spent

    prev_m, prev_y = _prev_month(month, year)
    prev_spent = await _total_spent(db, user_uuid, prev_m, prev_y)
    vs_last_month_pct = (
        float((total_spent - prev_spent) / prev_spent * 100) if prev_spent > 0 else 0.0
    )

    cat_rows = await db.execute(
        select(
            Expense.category_id,
            func.coalesce(Category.name, "Uncategorized").label("category_name"),
            func.coalesce(Category.color, "#6B6E88").label("color"),
            func.coalesce(Category.icon, "dots-circle").label("icon"),
            func.sum(Expense.amount).label("total"),
        )
        .outerjoin(Category, Expense.category_id == Category.id)
        .where(
            Expense.user_id == user_uuid,
            Expense.date >= first,
            Expense.date <= last,
        )
        .group_by(
            Expense.category_id,
            Category.name,
            Category.color,
            Category.icon,
        )
        .order_by(func.sum(Expense.amount).desc())
    )

    by_category = [
        CategorySpend(
            category_id=row.category_id,
            category_name=row.category_name,
            color=row.color,
            icon=row.icon,
            total=row.total,
            percentage=float(row.total / total_spent * 100) if total_spent > 0 else 0.0,
        )
        for row in cat_rows.all()
    ]

    return MonthlySummaryResponse(
        month=month,
        year=year,
        total_spent=total_spent,
        total_income=total_income,
        net_cashflow=net_cashflow,
        vs_last_month_pct=vs_last_month_pct,
        by_category=by_category,
    )


async def get_cashflow_trend(
    db: AsyncSession,
    user_id: str,
    months: int = 6,
    end_month: int | None = None,
    end_year: int | None = None,
) -> list[CashflowEntryResponse]:
    """
    Return N calendar months of income/spent/net ending at end_month/end_year
    (defaults to current month), ordered oldest → newest for chart rendering.
    """
    user_uuid = uuid.UUID(user_id)
    today = date.today()
    if end_month is not None and end_year is not None:
        m, y = end_month, end_year
    else:
        m, y = today.month, today.year

    trend: list[CashflowEntryResponse] = []
    for _ in range(months):
        spent = await _total_spent(db, user_uuid, m, y)
        income = await _total_income(db, user_uuid, m, y)
        trend.append(CashflowEntryResponse(month=m, year=y, income=income, spent=spent, net=income - spent))
        m, y = _prev_month(m, y)

    trend.reverse()
    return trend
