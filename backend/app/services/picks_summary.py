"""Short human-readable summaries for why a stock made the daily picks list."""


def build_why_summary(
    rank: int,
    score: float,
    pe_ratio: float | None,
    momentum_pct: float | None,
    sector: str | None,
) -> str:
    """
    One-line screener explanation: rank, score, and the main drivers (P/E, momentum, sector).
    """
    drivers: list[str] = []
    if momentum_pct is not None:
        if momentum_pct >= 10:
            drivers.append(f"strong 1-month momentum (+{momentum_pct:.1f}%)")
        elif momentum_pct > 0:
            drivers.append(f"positive recent trend (+{momentum_pct:.1f}%)")
        elif momentum_pct > -5:
            drivers.append(f"steady 1-month price ({momentum_pct:+.1f}%)")
        else:
            drivers.append(
                f"weaker 1-month move ({momentum_pct:.1f}%) but strong overall score"
            )
    if pe_ratio is not None and pe_ratio > 0:
        if 10 <= pe_ratio <= 28:
            drivers.append(f"reasonable valuation (P/E {pe_ratio:.1f})")
        elif pe_ratio < 10:
            drivers.append(f"value-leaning P/E ({pe_ratio:.1f})")
        else:
            drivers.append(f"P/E {pe_ratio:.1f}")
    if sector:
        drivers.append(sector)
    if not drivers:
        drivers.append("strong liquidity and blended screener score")

    return (
        f"Ranked #{rank} today (score {score:.0f}) — "
        f"{' · '.join(drivers[:3])}."
    )
