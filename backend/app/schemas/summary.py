from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel


class CategorySpend(BaseModel):
    category_id: Optional[uuid.UUID]
    category_name: str
    color: str
    icon: str
    total: Decimal
    percentage: float


class MonthlySummaryResponse(BaseModel):
    total_spent: Decimal
    total_income: Decimal
    net_cashflow: Decimal
    vs_last_month_pct: float
    by_category: list[CategorySpend]


class CashflowEntryResponse(BaseModel):
    month: int
    year: int
    income: Decimal
    spent: Decimal
    net: Decimal
