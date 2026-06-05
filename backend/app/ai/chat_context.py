"""Build portfolio + spending context for financial chat."""

from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.services.portfolio_service import get_net_worth, get_portfolio_summary, list_holdings_with_quotes
from app.services.summary_service import get_monthly_summary


async def build_financial_context(db: AsyncSession, user_id: str) -> str:
    """
    Summarize the user's money tracker + portfolio data for Claude system context.
    """
    now = datetime.now(timezone.utc)
    month, year = now.month, now.year
    lines: list[str] = []

    try:
        summary = await get_monthly_summary(db, user_id, month, year)
        lines.append(
            f"Spending ({month}/{year}): ${float(summary.total_spent):.2f} spent, "
            f"${float(summary.total_income):.2f} income, net ${float(summary.net_cashflow):.2f}"
        )
        if summary.vs_last_month_pct is not None:
            lines.append(f"Spending vs last month: {summary.vs_last_month_pct:+.1f}%")
        top_cats = sorted(summary.by_category, key=lambda c: c.total, reverse=True)[:5]
        if top_cats:
            cat_bits = ", ".join(f"{c.category_name} ${float(c.total):.0f}" for c in top_cats)
            lines.append(f"Top categories this month: {cat_bits}")
    except Exception:
        lines.append("Spending: no data for current month.")

    try:
        nw = await get_net_worth(db, user_id)
        lines.append(
            f"Net worth: ${nw.net_worth:.2f} "
            f"(portfolio ${nw.portfolio_value:.2f}, cash estimate ${nw.cash_estimate:.2f})"
        )
    except Exception:
        lines.append("Net worth: unavailable.")

    try:
        port = await get_portfolio_summary(db, user_id)
        if port.holdings_count > 0:
            lines.append(
                f"Portfolio: ${port.total_market_value:.2f} value, "
                f"${port.total_cost_basis:.2f} cost, "
                f"P&L ${port.total_unrealized_pnl:.2f} ({port.total_unrealized_pnl_pct:+.1f}%)"
            )
            alloc = ", ".join(
                f"{a.symbol} {a.percentage:.0f}%" for a in port.allocation[:6]
            )
            if alloc:
                lines.append(f"Allocation: {alloc}")
    except Exception:
        lines.append("Portfolio: no holdings.")

    try:
        holdings = await list_holdings_with_quotes(db, user_id)
        if holdings:
            hold_lines = []
            for h in holdings[:8]:
                hold_lines.append(
                    f"{h.symbol}: {float(h.quantity):.2f} sh @ ${h.current_price:.2f}, "
                    f"P&L {h.unrealized_pnl_pct:+.1f}%"
                )
            lines.append("Holdings: " + "; ".join(hold_lines))
    except Exception:
        pass

    return "\n".join(lines)
