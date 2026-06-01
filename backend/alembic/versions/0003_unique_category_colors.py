"""Assign unique colors to default categories

Revision ID: 0003
Revises: 0002
Create Date: 2026-06-01

"""
from typing import Sequence, Union

from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# One distinct color per default category (charts, chips, icons).
CATEGORY_COLORS: dict[str, str] = {
    "Groceries": "#44CC88",
    "Dining": "#FFB830",
    "Transport": "#FF8C42",
    "Entertainment": "#A78BFA",
    "Health": "#FF6B6B",
    "Shopping": "#E879F9",
    "Utilities": "#3FEFCF",
    "Travel": "#5B9EFF",
    "Education": "#7CDB6F",
    "Other": "#6B6E88",
}


def upgrade() -> None:
    for name, color in CATEGORY_COLORS.items():
        op.execute(
            f"""
            UPDATE categories
            SET color = '{color}'
            WHERE user_id IS NULL AND is_default = true AND name = '{name}'
            """
        )


def downgrade() -> None:
    # Restore 0002 seed palette (had duplicates).
    legacy = {
        "Groceries": "#C8F135",
        "Dining": "#FFB830",
        "Transport": "#FFB830",
        "Entertainment": "#A78BFA",
        "Health": "#FF6B6B",
        "Shopping": "#A78BFA",
        "Utilities": "#3FEFCF",
        "Travel": "#3FEFCF",
        "Education": "#C8F135",
        "Other": "#6B6E88",
    }
    for name, color in legacy.items():
        op.execute(
            f"""
            UPDATE categories
            SET color = '{color}'
            WHERE user_id IS NULL AND is_default = true AND name = '{name}'
            """
        )
