import uuid
from calendar import monthrange
from datetime import date, datetime, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.expense import Expense
from app.models.holding import Holding, HoldingTransaction
from app.models.income import Income
from app.schemas.portfolio import (
    AllocationSlice,
    HoldingCreate,
    HoldingResponse,
    HoldingTransactionCreate,
    HoldingTransactionResponse,
    HoldingWithQuoteResponse,
    NetWorthResponse,
    PortfolioPerformanceEntry,
    PortfolioPerformanceResponse,
    PortfolioSummaryResponse,
)
from app.services.market_data import get_quotes
from app.services.market_data.historical import get_month_end_close


def _normalize_symbol(symbol: str) -> str:
    return symbol.strip().upper()


def _total_amount(quantity: Decimal, price: Decimal) -> Decimal:
    return (quantity * price).quantize(Decimal("0.01"))


def _weighted_avg_cost(
    old_qty: Decimal,
    old_avg: Decimal,
    add_qty: Decimal,
    add_price: Decimal,
) -> Decimal:
    if old_qty <= 0:
        return add_price
    total_cost = old_qty * old_avg + add_qty * add_price
    new_qty = old_qty + add_qty
    return (total_cost / new_qty).quantize(Decimal("0.0001"))


def _prev_month(month: int, year: int) -> tuple[int, int]:
    if month == 1:
        return 12, year - 1
    return month - 1, year


def _month_end_date(month: int, year: int) -> date:
    return date(year, month, monthrange(year, month)[1])


async def _get_active_holding(
    db: AsyncSession, user_uuid: uuid.UUID, holding_id: uuid.UUID
) -> Holding:
    result = await db.execute(
        select(Holding).where(
            Holding.id == holding_id,
            Holding.user_id == user_uuid,
            Holding.deleted_at.is_(None),
        )
    )
    holding = result.scalar_one_or_none()
    if holding is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Holding not found")
    return holding


async def _get_owned_holding(
    db: AsyncSession, user_uuid: uuid.UUID, holding_id: uuid.UUID
) -> Holding:
    """Active or closed — for reading trade history."""
    result = await db.execute(
        select(Holding).where(
            Holding.id == holding_id,
            Holding.user_id == user_uuid,
        )
    )
    holding = result.scalar_one_or_none()
    if holding is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Holding not found")
    return holding


async def create_holding(
    db: AsyncSession, user_id: str, data: HoldingCreate
) -> HoldingResponse:
    """Open a new position with an initial buy transaction."""
    user_uuid = uuid.UUID(user_id)
    symbol = _normalize_symbol(data.symbol)
    traded_at = data.traded_at or date.today()

    existing = await db.execute(
        select(Holding).where(
            Holding.user_id == user_uuid,
            Holding.symbol == symbol,
            Holding.deleted_at.is_(None),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Position already exists for {symbol}. Add a buy transaction instead.",
        )

    total = _total_amount(data.quantity, data.price_per_share)
    holding = Holding(
        user_id=user_uuid,
        symbol=symbol,
        company_name=data.company_name,
        quantity=data.quantity,
        average_cost=data.price_per_share,
        currency_code="USD",
    )
    db.add(holding)
    await db.flush()

    tx = HoldingTransaction(
        user_id=user_uuid,
        holding_id=holding.id,
        symbol=symbol,
        side="buy",
        quantity=data.quantity,
        price_per_share=data.price_per_share,
        total_amount=total,
        traded_at=traded_at,
        note=data.note,
    )
    db.add(tx)
    await db.commit()
    await db.refresh(holding)
    return HoldingResponse.model_validate(holding)


async def list_holdings_with_quotes(
    db: AsyncSession, user_id: str
) -> list[HoldingWithQuoteResponse]:
    """List active holdings enriched with live quotes and unrealized P&L."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(Holding)
        .where(Holding.user_id == user_uuid, Holding.deleted_at.is_(None))
        .order_by(Holding.symbol)
    )
    holdings = list(result.scalars().all())
    if not holdings:
        return []

    quotes = await get_quotes([h.symbol for h in holdings])
    out: list[HoldingWithQuoteResponse] = []

    for h in holdings:
        q = quotes.get(h.symbol.upper())
        if q is None:
            continue
        qty = float(h.quantity)
        avg = float(h.average_cost)
        price = q.price
        market_value = qty * price
        cost_basis = qty * avg
        pnl = market_value - cost_basis
        pnl_pct = (pnl / cost_basis * 100) if cost_basis > 0 else 0.0
        base = HoldingResponse.model_validate(h)
        out.append(
            HoldingWithQuoteResponse(
                **base.model_dump(),
                current_price=price,
                market_value=round(market_value, 2),
                cost_basis=round(cost_basis, 2),
                unrealized_pnl=round(pnl, 2),
                unrealized_pnl_pct=round(pnl_pct, 2),
                data_source=q.data_source,
                is_delayed=q.is_delayed,
                as_of=q.as_of,
            )
        )
    return out


async def add_transaction(
    db: AsyncSession,
    user_id: str,
    holding_id: uuid.UUID,
    data: HoldingTransactionCreate,
) -> HoldingTransactionResponse:
    """Record a buy or sell and update position quantity and average cost."""
    user_uuid = uuid.UUID(user_id)
    holding = await _get_active_holding(db, user_uuid, holding_id)
    traded_at = data.traded_at or date.today()
    total = _total_amount(data.quantity, data.price_per_share)

    if data.side == "sell":
        if data.quantity > holding.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Sell quantity exceeds holdings",
            )
        holding.quantity -= data.quantity
        if holding.quantity == 0:
            holding.deleted_at = datetime.now(timezone.utc)
    else:
        holding.average_cost = _weighted_avg_cost(
            holding.quantity,
            holding.average_cost,
            data.quantity,
            data.price_per_share,
        )
        holding.quantity += data.quantity

    tx = HoldingTransaction(
        user_id=user_uuid,
        holding_id=holding.id,
        symbol=holding.symbol,
        side=data.side,
        quantity=data.quantity,
        price_per_share=data.price_per_share,
        total_amount=total,
        traded_at=traded_at,
        note=data.note,
    )
    db.add(tx)
    await db.commit()
    await db.refresh(tx)
    return HoldingTransactionResponse.model_validate(tx)


async def list_closed_holdings(
    db: AsyncSession, user_id: str
) -> list[HoldingResponse]:
    """Positions that were closed (soft-deleted), newest first."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(Holding)
        .where(
            Holding.user_id == user_uuid,
            Holding.deleted_at.isnot(None),
        )
        .order_by(Holding.deleted_at.desc())
    )
    return [HoldingResponse.model_validate(h) for h in result.scalars().all()]


async def list_transactions(
    db: AsyncSession, user_id: str, holding_id: uuid.UUID
) -> list[HoldingTransactionResponse]:
    """Trade history for one holding (active or closed)."""
    user_uuid = uuid.UUID(user_id)
    await _get_owned_holding(db, user_uuid, holding_id)
    result = await db.execute(
        select(HoldingTransaction)
        .where(
            HoldingTransaction.holding_id == holding_id,
            HoldingTransaction.user_id == user_uuid,
        )
        .order_by(HoldingTransaction.traded_at.desc(), HoldingTransaction.created_at.desc())
    )
    return [
        HoldingTransactionResponse.model_validate(t) for t in result.scalars().all()
    ]


async def delete_holding(
    db: AsyncSession, user_id: str, holding_id: uuid.UUID
) -> None:
    """Soft-delete a position (keeps transaction history)."""
    user_uuid = uuid.UUID(user_id)
    holding = await _get_active_holding(db, user_uuid, holding_id)
    holding.deleted_at = datetime.now(timezone.utc)
    holding.quantity = Decimal("0")
    await db.commit()


async def get_portfolio_summary(
    db: AsyncSession, user_id: str
) -> PortfolioSummaryResponse:
    """Aggregate market value, cost basis, P&L, and allocation by symbol."""
    enriched = await list_holdings_with_quotes(db, user_id)
    if not enriched:
        now = datetime.now(timezone.utc)
        return PortfolioSummaryResponse(
            total_market_value=0.0,
            total_cost_basis=0.0,
            total_unrealized_pnl=0.0,
            total_unrealized_pnl_pct=0.0,
            holdings_count=0,
            allocation=[],
            data_source="none",
            is_delayed=True,
            as_of=now,
        )

    total_mv = sum(h.market_value for h in enriched)
    total_cost = sum(h.cost_basis for h in enriched)
    total_pnl = total_mv - total_cost
    total_pnl_pct = (total_pnl / total_cost * 100) if total_cost > 0 else 0.0
    allocation = [
        AllocationSlice(
            symbol=h.symbol,
            market_value=h.market_value,
            percentage=round((h.market_value / total_mv * 100) if total_mv > 0 else 0, 2),
        )
        for h in enriched
    ]
    allocation.sort(key=lambda a: a.market_value, reverse=True)
    latest = max(enriched, key=lambda h: h.as_of)
    return PortfolioSummaryResponse(
        total_market_value=round(total_mv, 2),
        total_cost_basis=round(total_cost, 2),
        total_unrealized_pnl=round(total_pnl, 2),
        total_unrealized_pnl_pct=round(total_pnl_pct, 2),
        holdings_count=len(enriched),
        allocation=allocation,
        data_source=latest.data_source,
        is_delayed=latest.is_delayed,
        as_of=latest.as_of,
    )


async def get_net_worth(db: AsyncSession, user_id: str) -> NetWorthResponse:
    """
    Net worth = portfolio market value + cash estimate.
    Cash estimate = all-time income minus all-time expenses (Module 1 proxy).
    """
    summary = await get_portfolio_summary(db, user_id)
    user_uuid = uuid.UUID(user_id)

    income_result = await db.execute(
        select(func.coalesce(func.sum(Income.amount), Decimal("0"))).where(
            Income.user_id == user_uuid
        )
    )
    expense_result = await db.execute(
        select(func.coalesce(func.sum(Expense.amount), Decimal("0"))).where(
            Expense.user_id == user_uuid
        )
    )
    total_income = float(income_result.scalar_one())
    total_expenses = float(expense_result.scalar_one())
    cash_estimate = round(total_income - total_expenses, 2)
    portfolio_value = summary.total_market_value

    return NetWorthResponse(
        portfolio_value=portfolio_value,
        cash_estimate=cash_estimate,
        net_worth=round(portfolio_value + cash_estimate, 2),
        total_unrealized_pnl=summary.total_unrealized_pnl,
        as_of=summary.as_of,
        is_delayed=summary.is_delayed,
    )


async def get_portfolio_performance(
    db: AsyncSession, user_id: str, months: int = 6
) -> PortfolioPerformanceResponse:
    """
    Estimate portfolio market value and cost basis at each month-end for the last N months.
    Replays all buy/sell transactions; uses live quotes for the current month and
    historical month-end closes otherwise.
    """
    user_uuid = uuid.UUID(user_id)
    months = max(1, min(months, 24))

    tx_result = await db.execute(
        select(HoldingTransaction)
        .where(HoldingTransaction.user_id == user_uuid)
        .order_by(HoldingTransaction.traded_at.asc(), HoldingTransaction.created_at.asc())
    )
    tx_list = list(tx_result.scalars().all())

    today = date.today()
    m, y = today.month, today.year
    month_points: list[tuple[int, int, date]] = []
    for _ in range(months):
        month_points.append((m, y, _month_end_date(m, y)))
        m, y = _prev_month(m, y)
    month_points.reverse()

    entries: list[PortfolioPerformanceEntry] = []
    sources: set[str] = set()

    for month, year, end_d in month_points:
        qty_by_symbol: dict[str, Decimal] = {}
        avg_by_symbol: dict[str, Decimal] = {}

        for tx in tx_list:
            if tx.traded_at > end_d:
                break
            sym = tx.symbol.upper()
            qty = qty_by_symbol.get(sym, Decimal("0"))
            avg = avg_by_symbol.get(sym, Decimal("0"))
            if tx.side == "buy":
                avg = _weighted_avg_cost(qty, avg, tx.quantity, tx.price_per_share)
                qty += tx.quantity
            else:
                qty -= tx.quantity
            qty_by_symbol[sym] = qty
            avg_by_symbol[sym] = avg

        active = {s: qty_by_symbol[s] for s in qty_by_symbol if qty_by_symbol[s] > 0}
        if not active:
            entries.append(
                PortfolioPerformanceEntry(
                    month=month, year=year, market_value=0.0, cost_basis=0.0
                )
            )
            continue

        cost_basis = sum(
            float(active[s] * avg_by_symbol[s]) for s in active
        )
        market_value = 0.0
        is_current = month == today.month and year == today.year

        if is_current:
            quotes = await get_quotes(list(active.keys()))
            for sym, qty in active.items():
                q = quotes.get(sym)
                if q:
                    market_value += float(qty) * q.price
                    sources.add(q.data_source)
                else:
                    market_value += float(qty) * float(avg_by_symbol[sym])
                    sources.add("cost_fallback")
        else:
            for sym, qty in active.items():
                px = await get_month_end_close(sym, year, month)
                if px is None or px <= 0:
                    px = float(avg_by_symbol[sym])
                    sources.add("cost_fallback")
                else:
                    sources.add("historical")
                market_value += float(qty) * px

        entries.append(
            PortfolioPerformanceEntry(
                month=month,
                year=year,
                market_value=round(market_value, 2),
                cost_basis=round(cost_basis, 2),
            )
        )

    data_source = (
        "mixed"
        if len(sources) > 1
        else (next(iter(sources)) if sources else "none")
    )
    return PortfolioPerformanceResponse(
        entries=entries,
        months=months,
        is_delayed=True,
        data_source=data_source,
    )
