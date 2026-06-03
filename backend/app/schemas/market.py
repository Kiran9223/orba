from datetime import datetime

from pydantic import BaseModel, Field


class QuoteResponse(BaseModel):
    symbol: str
    price: float
    data_source: str = Field(description="polygon or yfinance")
    is_delayed: bool = True
    as_of: datetime
    company_name: str | None = None
