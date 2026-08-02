from __future__ import annotations

import uuid
from datetime import date as DateType
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator


class ExpenseCreate(BaseModel):
    category_id: Optional[uuid.UUID] = None
    payment_method_id: Optional[uuid.UUID] = None
    amount: Decimal
    description: str
    note: Optional[str] = None
    date: DateType
    is_recurring: bool = False
    recurrence_pattern: Optional[str] = None
    share_with_partner: bool = False

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("amount must be positive")
        return v


class ExpenseUpdate(BaseModel):
    category_id: Optional[uuid.UUID] = None
    payment_method_id: Optional[uuid.UUID] = None
    amount: Optional[Decimal] = None
    description: Optional[str] = None
    note: Optional[str] = None
    date: Optional[DateType] = None
    is_recurring: Optional[bool] = None
    recurrence_pattern: Optional[str] = None
    share_with_partner: Optional[bool] = None

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v: Optional[Decimal]) -> Optional[Decimal]:
        if v is not None and v <= 0:
            raise ValueError("amount must be positive")
        return v


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    category_id: Optional[uuid.UUID]
    payment_method_id: Optional[uuid.UUID] = None
    payment_method_name: Optional[str] = None
    payment_method_last_four: Optional[str] = None
    amount: Decimal
    description: str
    note: Optional[str]
    date: DateType
    is_recurring: bool
    recurrence_pattern: Optional[str]
    ai_categorized: bool
    visibility: str = "private"
    couple_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime
