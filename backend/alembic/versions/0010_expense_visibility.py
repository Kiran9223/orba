"""Shared expense visibility for couple mode

Revision ID: 0010
Revises: 0009
Create Date: 2026-06-01

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0010"
down_revision: Union[str, None] = "0009"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "expenses",
        sa.Column("visibility", sa.String(16), nullable=False, server_default="private"),
    )
    op.add_column(
        "expenses",
        sa.Column(
            "couple_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("couples.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    op.create_index("ix_expenses_couple_visibility", "expenses", ["couple_id", "visibility"])


def downgrade() -> None:
    op.drop_index("ix_expenses_couple_visibility", table_name="expenses")
    op.drop_column("expenses", "couple_id")
    op.drop_column("expenses", "visibility")
