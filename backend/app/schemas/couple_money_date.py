from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class MoneyDateSection(BaseModel):
    title: str
    minutes: int = Field(ge=1, le=120)
    intro: str
    talking_points: list[str]
    activity: str | None = None


class MoneyDatePlanResponse(BaseModel):
    id: uuid.UUID
    couple_id: uuid.UUID
    month: int
    year: int
    title: str
    estimated_minutes: int
    sections: list[MoneyDateSection]
    closing_note: str
    used_claude: bool
    generated_at: datetime


class MoneyDateStatusResponse(BaseModel):
    """Whether a plan exists for the requested calendar month."""

    month: int
    year: int
    has_plan: bool
    plan: MoneyDatePlanResponse | None = None
    can_generate: bool = False
