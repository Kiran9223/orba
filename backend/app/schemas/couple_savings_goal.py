from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

GoalStatus = Literal["active", "completed"]


class SavingsGoalCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    target_amount: Decimal
    target_date: date | None = None

    @field_validator("target_amount")
    @classmethod
    def target_must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("target_amount must be positive")
        return v


class SavingsGoalUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    target_amount: Decimal | None = None
    saved_amount: Decimal | None = None
    target_date: date | None = None
    status: GoalStatus | None = None

    @field_validator("target_amount", "saved_amount")
    @classmethod
    def amounts_non_negative(cls, v: Decimal | None) -> Decimal | None:
        if v is not None and v < 0:
            raise ValueError("amount must be non-negative")
        return v


class SavingsGoalContribute(BaseModel):
    amount: Decimal

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("amount must be positive")
        return v


class SavingsGoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    couple_id: uuid.UUID
    title: str
    target_amount: Decimal
    saved_amount: Decimal
    target_date: date | None
    status: str
    progress_percent: float
    created_by_user_id: uuid.UUID
    created_by_name: str
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime
