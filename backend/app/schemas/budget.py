from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, field_validator

VALID_PERIODS = {"monthly", "weekly"}


class BudgetCreate(BaseModel):
    category_id: uuid.UUID
    amount_limit: Decimal
    period: str

    @field_validator("amount_limit")
    @classmethod
    def amount_must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("amount_limit must be positive")
        return v

    @field_validator("period")
    @classmethod
    def period_must_be_valid(cls, v: str) -> str:
        if v not in VALID_PERIODS:
            raise ValueError(f"period must be one of {VALID_PERIODS}")
        return v


class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    category_id: uuid.UUID
    amount_limit: Decimal
    period: str
    created_at: datetime
    updated_at: datetime


class BudgetStatusResponse(BaseModel):
    """Budget with live spending data — computed fields filled by service."""

    id: uuid.UUID
    user_id: uuid.UUID
    category_id: uuid.UUID
    category_name: str
    category_icon: str
    category_color: str
    amount_limit: Decimal
    period: str
    amount_spent: Decimal
    percentage_used: float
    is_over_budget: bool
    created_at: datetime
    updated_at: datetime
