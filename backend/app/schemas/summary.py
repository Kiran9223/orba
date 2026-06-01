from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, computed_field, field_serializer


class CategorySpend(BaseModel):
    category_id: Optional[uuid.UUID]
    category_name: str
    color: str
    icon: str
    total: Decimal
    percentage: float

    @computed_field
    @property
    def category_color(self) -> str:
        return self.color

    @computed_field
    @property
    def category_icon(self) -> str:
        return self.icon


class MonthlySummaryResponse(BaseModel):
    month: int
    year: int
    total_spent: Decimal
    total_income: Decimal
    net_cashflow: Decimal
    vs_last_month_pct: float
    by_category: list[CategorySpend]

    @computed_field
    @property
    def net(self) -> Decimal:
        """Alias used by mobile clients."""
        return self.net_cashflow


class CashflowEntryResponse(BaseModel):
    month: int
    year: int
    income: Decimal
    spent: Decimal
    net: Decimal

    @field_serializer("income", "spent", "net")
    def serialize_money(self, value: Decimal) -> float:
        return float(value)
