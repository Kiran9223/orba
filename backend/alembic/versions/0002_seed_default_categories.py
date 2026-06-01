"""Seed default system categories

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-26

"""
from typing import Sequence, Union

import uuid
from alembic import op
import sqlalchemy as sa

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_CATEGORIES = [
    {"name": "Groceries",     "icon": "shopping-cart",   "color": "#44CC88"},
    {"name": "Dining",        "icon": "tools-kitchen-2", "color": "#FFB830"},
    {"name": "Transport",     "icon": "car",             "color": "#FF8C42"},
    {"name": "Entertainment", "icon": "device-gamepad",  "color": "#A78BFA"},
    {"name": "Health",        "icon": "heartbeat",       "color": "#FF6B6B"},
    {"name": "Shopping",      "icon": "shirt",           "color": "#E879F9"},
    {"name": "Utilities",     "icon": "bolt",            "color": "#3FEFCF"},
    {"name": "Travel",        "icon": "plane",           "color": "#5B9EFF"},
    {"name": "Education",     "icon": "book",            "color": "#7CDB6F"},
    {"name": "Other",         "icon": "dots-circle",     "color": "#6B6E88"},
]


def upgrade() -> None:
    categories_table = sa.table(
        "categories",
        sa.column("id", sa.dialects.postgresql.UUID if False else sa.String),
        sa.column("user_id", sa.String),
        sa.column("name", sa.String),
        sa.column("icon", sa.String),
        sa.column("color", sa.String),
        sa.column("is_default", sa.Boolean),
    )

    op.bulk_insert(
        categories_table,
        [
            {
                "id": str(uuid.uuid4()),
                "user_id": None,
                "name": cat["name"],
                "icon": cat["icon"],
                "color": cat["color"],
                "is_default": True,
            }
            for cat in DEFAULT_CATEGORIES
        ],
    )


def downgrade() -> None:
    op.execute("DELETE FROM categories WHERE is_default = true AND user_id IS NULL")
