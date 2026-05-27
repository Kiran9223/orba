from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class IncomeCreate(BaseModel):
    amount: Decimal
    source: str
    date: date
    is_recurring: bool = False
    recurrence_pattern: Optional[str] = None

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("amount must be positive")
        return v


class IncomeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    amount: Decimal
    source: str
    date: date
    is_recurring: bool
    recurrence_pattern: Optional[str]
    created_at: datetime
