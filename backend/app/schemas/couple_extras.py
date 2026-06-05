from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.couple_guardrail import RULE_COMBINED_MONTHLY, RULE_SHARED_MONTHLY, VALID_RULE_TYPES

GuardrailRuleType = Literal["combined_monthly_spend", "shared_monthly_spend"]


class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    milestone_key: str
    title: str
    description: str
    emoji: str
    unlocked_at: datetime


class GuardrailCreate(BaseModel):
    rule_type: GuardrailRuleType
    threshold_amount: Decimal
    label: str | None = Field(default=None, max_length=80)

    @field_validator("threshold_amount")
    @classmethod
    def threshold_positive(cls, v: Decimal) -> Decimal:
        if v <= 0:
            raise ValueError("threshold_amount must be positive")
        return v

    @field_validator("rule_type")
    @classmethod
    def rule_valid(cls, v: str) -> str:
        if v not in VALID_RULE_TYPES:
            raise ValueError(f"rule_type must be one of {VALID_RULE_TYPES}")
        return v


class GuardrailUpdate(BaseModel):
    threshold_amount: Decimal | None = None
    label: str | None = Field(default=None, max_length=80)
    is_active: bool | None = None


class GuardrailStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    rule_type: str
    rule_label: str
    threshold_amount: Decimal
    current_amount: Decimal
    percent_used: float
    is_triggered: bool
    is_active: bool
    created_at: datetime


def default_rule_label(rule_type: str) -> str:
    if rule_type == RULE_SHARED_MONTHLY:
        return "Shared spending cap"
    return "Combined spending cap"
