from __future__ import annotations

import re
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

HEX_COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")


class PaymentMethodCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    last_four: str | None = Field(default=None, max_length=4)
    color: str = Field(default="#7C6FF7", max_length=7)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        return v.strip()

    @field_validator("last_four")
    @classmethod
    def digits_only(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        v = v.strip()
        if not v.isdigit() or len(v) != 4:
            raise ValueError("last_four must be exactly 4 digits")
        return v

    @field_validator("color")
    @classmethod
    def valid_hex(cls, v: str) -> str:
        if not HEX_COLOR.match(v):
            raise ValueError("color must be a hex color like #7C6FF7")
        return v


class PaymentMethodUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    last_four: str | None = Field(default=None, max_length=4)
    color: str | None = Field(default=None, max_length=7)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str | None) -> str | None:
        return v.strip() if v else v

    @field_validator("last_four")
    @classmethod
    def digits_only(cls, v: str | None) -> str | None:
        if v is None or v == "":
            return None
        v = v.strip()
        if not v.isdigit() or len(v) != 4:
            raise ValueError("last_four must be exactly 4 digits")
        return v

    @field_validator("color")
    @classmethod
    def valid_hex(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if not HEX_COLOR.match(v):
            raise ValueError("color must be a hex color like #7C6FF7")
        return v


class PaymentMethodResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    last_four: str | None
    color: str
    is_active: bool
    created_at: datetime
    updated_at: datetime
