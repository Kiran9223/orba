from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class HoldingCreate(BaseModel):
    symbol: str
    quantity: Decimal
    price_per_share: Decimal
    company_name: Optional[str] = None
    traded_at: Optional[date] = None
    note: Optional[str] = None

    @field_validator("symbol")
    @classmethod
    def normalize_symbol(cls, v: str) -> str:
        s = v.strip().upper()
        if not s or len(s) > 16:
            raise ValueError("invalid symbol")
        return s

    @field_validator("quantity", "price_per_share")
    @classmethod
    def must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("must be positive")
        return v


class HoldingTransactionCreate(BaseModel):
    side: Literal["buy", "sell"]
    quantity: Decimal
    price_per_share: Decimal
    traded_at: Optional[date] = None
    note: Optional[str] = None

    @field_validator("quantity", "price_per_share")
    @classmethod
    def must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("must be positive")
        return v


class HoldingTransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    holding_id: uuid.UUID
    symbol: str
    side: str
    quantity: Decimal
    price_per_share: Decimal
    total_amount: Decimal
    traded_at: date
    note: Optional[str]
    created_at: datetime


class HoldingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    symbol: str
    company_name: Optional[str]
    quantity: Decimal
    average_cost: Decimal
    currency_code: str
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class HoldingWithQuoteResponse(HoldingResponse):
    current_price: float
    market_value: float
    cost_basis: float
    unrealized_pnl: float
    unrealized_pnl_pct: float
    data_source: str
    is_delayed: bool
    as_of: datetime


class AllocationSlice(BaseModel):
    symbol: str
    market_value: float
    percentage: float


class PortfolioSummaryResponse(BaseModel):
    total_market_value: float
    total_cost_basis: float
    total_unrealized_pnl: float
    total_unrealized_pnl_pct: float
    holdings_count: int
    allocation: list[AllocationSlice]
    data_source: str
    is_delayed: bool
    as_of: datetime


class NetWorthResponse(BaseModel):
    portfolio_value: float
    cash_estimate: float
    net_worth: float
    total_unrealized_pnl: float
    as_of: datetime
    is_delayed: bool


class PortfolioPerformanceEntry(BaseModel):
    month: int
    year: int
    market_value: float
    cost_basis: float


class PortfolioPerformanceResponse(BaseModel):
    entries: list[PortfolioPerformanceEntry]
    months: int
    is_delayed: bool = True
    data_source: str = "mixed"
