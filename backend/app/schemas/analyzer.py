from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

ChartRange = Literal["1d", "1w", "1m", "1y"]


class TickerSearchResult(BaseModel):
    symbol: str
    name: str | None = None


class PriceBar(BaseModel):
    timestamp: datetime
    close: float


class ChartResponse(BaseModel):
    symbol: str
    range: ChartRange
    bars: list[PriceBar]
    data_source: str
    is_delayed: bool = True


class FundamentalsResponse(BaseModel):
    symbol: str
    company_name: str | None = None
    quote_type: str | None = None
    sector: str | None = None
    market_cap: float | None = None
    pe_ratio: float | None = None
    eps: float | None = None
    dividend_yield: float | None = None
    fifty_two_week_high: float | None = None
    fifty_two_week_low: float | None = None
    data_source: str = "yfinance"


class NewsSentimentItem(BaseModel):
    title: str
    label: str
    score: float


class SentimentResponse(BaseModel):
    symbol: str
    overall_label: str
    overall_score: float
    headlines: list[NewsSentimentItem]
    data_source: str
    model: str = "finbert"


class DeepAnalysisResponse(BaseModel):
    symbol: str
    analysis: str
    cached: bool
    generated_at: datetime


class WatchlistItemResponse(BaseModel):
    id: str
    symbol: str
    company_name: str | None
    created_at: datetime


class WatchlistCreate(BaseModel):
    symbol: str
    company_name: Optional[str] = None

    def normalized_symbol(self) -> str:
        return self.symbol.strip().upper()
