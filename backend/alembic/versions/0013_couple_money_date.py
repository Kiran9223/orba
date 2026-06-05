"""Monthly money date plans for couples

Revision ID: 0013
Revises: 0012
Create Date: 2026-06-01

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0013"
down_revision: Union[str, None] = "0012"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "couple_money_date_plans",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "couple_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("couples.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("plan_year", sa.Integer(), nullable=False),
        sa.Column("plan_month", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("estimated_minutes", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("sections_json", sa.Text(), nullable=False),
        sa.Column("closing_note", sa.Text(), nullable=False),
        sa.Column(
            "generated_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("used_claude", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.UniqueConstraint(
            "couple_id",
            "plan_year",
            "plan_month",
            name="uq_couple_money_date_period",
        ),
    )
    op.create_index(
        "ix_couple_money_date_couple_id",
        "couple_money_date_plans",
        ["couple_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_couple_money_date_couple_id", table_name="couple_money_date_plans")
    op.drop_table("couple_money_date_plans")
