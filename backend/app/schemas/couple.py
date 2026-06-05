from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class PartnerSummary(BaseModel):
    user_id: str
    full_name: str
    email: str


class CoupleStatusResponse(BaseModel):
    status: str
    couple_id: str | None = None
    invite_code: str | None = None
    invite_expires_at: datetime | None = None
    invite_expired: bool = False
    partner: PartnerSummary | None = None
    linked_at: datetime | None = None
    waiting_for_partner: bool = False


class CoupleInviteResponse(BaseModel):
    couple_id: str
    invite_code: str
    status: str
    invite_expires_at: datetime | None = None


class CoupleJoinRequest(BaseModel):
    invite_code: str = Field(..., min_length=6, max_length=8)


class PartnerNetWorthSlice(BaseModel):
    user_id: str
    full_name: str
    net_worth: float
    portfolio_value: float
    cash_estimate: float


class SharedNetWorthResponse(BaseModel):
    combined_net_worth: float
    combined_portfolio: float
    combined_cash: float
    partners: list[PartnerNetWorthSlice]


class CoupleScoresResponse(BaseModel):
    compatibility_score: int = Field(ge=0, le=100)
    health_score: int = Field(ge=0, le=100)
    compatibility_hint: str
    health_hint: str


class SharedExpenseItem(BaseModel):
    id: UUID
    user_id: UUID
    owner_name: str
    amount: Decimal
    description: str
    date: date
    category_name: str | None = None
