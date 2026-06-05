"""Rule-based financial compatibility and health scores for couples."""

from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.couple import CoupleScoresResponse
from app.services.summary_service import get_monthly_summary


async def compute_couple_scores(
    db: AsyncSession, user_id: str, partner_id: str
) -> CoupleScoresResponse:
    """
    Score the pair 0–100 using savings behavior and spending overlap (free algorithms).
    """
    now = datetime.now(timezone.utc)
    month, year = now.month, now.year

    summary_a = await get_monthly_summary(db, user_id, month, year)
    summary_b = await get_monthly_summary(db, partner_id, month, year)

    def savings_rate(total_income, total_spent) -> float:
        inc = float(total_income)
        if inc <= 0:
            return 0.0
        return max(0.0, min(1.0, (inc - float(total_spent)) / inc))

    rate_a = savings_rate(summary_a.total_income, summary_a.total_spent)
    rate_b = savings_rate(summary_b.total_income, summary_b.total_spent)
    rate_delta = abs(rate_a - rate_b)

    cats_a = {c.category_name.lower() for c in summary_a.by_category if c.total > 0}
    cats_b = {c.category_name.lower() for c in summary_b.by_category if c.total > 0}
    overlap = len(cats_a & cats_b)
    union = len(cats_a | cats_b) or 1
    overlap_pct = overlap / union

    compatibility = int(
        round(55 + (1.0 - rate_delta) * 25 + overlap_pct * 20)
    )
    compatibility = max(0, min(100, compatibility))

    avg_savings = (rate_a + rate_b) / 2
    net_a = float(summary_a.net_cashflow)
    net_b = float(summary_b.net_cashflow)
    both_positive = net_a >= 0 and net_b >= 0

    health = int(round(40 + avg_savings * 40 + (20 if both_positive else 0)))
    health = max(0, min(100, health))

    if compatibility >= 75:
        compat_hint = "Strong alignment on saving and spending patterns this month."
    elif compatibility >= 50:
        compat_hint = "Moderate overlap — worth syncing on top categories and savings goals."
    else:
        compat_hint = "Different money rhythms this month — a shared budget chat could help."

    if health >= 75:
        health_hint = "Healthy cashflow as a pair with room to save together."
    elif health >= 50:
        health_hint = "Stable but watch spending — one or both budgets are tight."
    else:
        health_hint = "Cashflow is strained — focus on essentials and shared limits."

    return CoupleScoresResponse(
        compatibility_score=compatibility,
        health_score=health,
        compatibility_hint=compat_hint,
        health_hint=health_hint,
    )
