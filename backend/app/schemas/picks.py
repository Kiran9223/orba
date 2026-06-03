from datetime import date, datetime

from pydantic import BaseModel, Field


class DailyPickItem(BaseModel):
    symbol: str
    company_name: str | None = None
    sector: str | None = None
    rank: int
    score: float
    price_at_pick: float | None = None
    pe_ratio: float | None = None
    momentum_pct: float | None = None
    why_summary: str | None = None
    rationale: str | None = None
    return_since_pick_pct: float | None = None


class DailyPicksResponse(BaseModel):
    pick_date: date
    picks: list[DailyPickItem]
    generated_at: datetime
    ai_rationale: bool = False


class DailyPicksHistoryResponse(BaseModel):
    batches: list[DailyPicksResponse] = Field(default_factory=list)
