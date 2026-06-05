"""Build couple context for the monthly money date planner."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.couple_savings_goal import CoupleSavingsGoal, GOAL_STATUS_ACTIVE
from app.models.user import User
from app.services.couple_scores import compute_couple_scores
from app.services.couple_service import get_active_couple_id, get_partner_user_id, get_shared_net_worth
from app.services.summary_service import get_monthly_summary


async def build_couple_money_date_context(db: AsyncSession, user_id: str) -> str:
    """
    Summarize both partners' finances for Claude money date agenda generation.
    """
    partner_id = await get_partner_user_id(db, user_id)
    if partner_id is None:
        return "Couple is not fully linked."

    now = datetime.now(timezone.utc)
    month, year = now.month, now.year
    lines: list[str] = []

    user = await db.get(User, user_id)
    partner = await db.get(User, partner_id)
    name_a = user.full_name if user else "Partner A"
    name_b = partner.full_name if partner else "Partner B"
    lines.append(f"Couple: {name_a} and {name_b}")

    try:
        nw = await get_shared_net_worth(db, user_id)
        lines.append(
            f"Combined net worth: ${nw.combined_net_worth:.0f} "
            f"(portfolio ${nw.combined_portfolio:.0f}, cash est. ${nw.combined_cash:.0f})"
        )
        for p in nw.partners:
            lines.append(f"  {p.full_name}: net worth ${p.net_worth:.0f}")
    except Exception:
        lines.append("Combined net worth: unavailable")

    for label, uid in ((name_a, user_id), (name_b, str(partner_id))):
        try:
            s = await get_monthly_summary(db, uid, month, year)
            lines.append(
                f"{label} ({month}/{year}): spent ${float(s.total_spent):.0f}, "
                f"income ${float(s.total_income):.0f}, net ${float(s.net_cashflow):.0f}"
            )
            top = sorted(s.by_category, key=lambda c: c.total, reverse=True)[:3]
            if top:
                cats = ", ".join(f"{c.category_name} ${float(c.total):.0f}" for c in top)
                lines.append(f"  Top categories: {cats}")
        except Exception:
            lines.append(f"{label}: no spending data this month")

    try:
        scores = await compute_couple_scores(db, user_id, str(partner_id))
        lines.append(
            f"Pair scores: compatibility {scores.compatibility_score}/100, "
            f"health {scores.health_score}/100"
        )
        lines.append(f"  Compatibility note: {scores.compatibility_hint}")
        lines.append(f"  Health note: {scores.health_hint}")
    except Exception:
        pass

    couple_id = await get_active_couple_id(db, user_id)
    if couple_id:
        goals_result = await db.execute(
            select(CoupleSavingsGoal).where(
                CoupleSavingsGoal.couple_id == couple_id,
                CoupleSavingsGoal.status == GOAL_STATUS_ACTIVE,
            )
        )
        goals = goals_result.scalars().all()
        if goals:
            goal_bits = []
            for g in goals[:5]:
                pct = (
                    float(g.saved_amount) / float(g.target_amount) * 100
                    if g.target_amount > 0
                    else 0
                )
                goal_bits.append(
                    f'"{g.title}" ${float(g.saved_amount):.0f}/${float(g.target_amount):.0f} ({pct:.0f}%)'
                )
            lines.append("Active savings goals: " + "; ".join(goal_bits))

    return "\n".join(lines)
