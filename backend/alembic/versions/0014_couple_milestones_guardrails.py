"""Couple milestones and spending guardrails

Revision ID: 0014
Revises: 0013
Create Date: 2026-06-01

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0014"
down_revision: Union[str, None] = "0013"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "couple_milestones",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "couple_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("couples.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("milestone_key", sa.String(64), nullable=False),
        sa.Column("title", sa.String(120), nullable=False),
        sa.Column("description", sa.String(300), nullable=False),
        sa.Column("emoji", sa.String(8), nullable=False, server_default="🎉"),
        sa.Column(
            "unlocked_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.UniqueConstraint("couple_id", "milestone_key", name="uq_couple_milestone_key"),
    )
    op.create_index("ix_couple_milestones_couple_id", "couple_milestones", ["couple_id"])

    op.create_table(
        "couple_guardrails",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "couple_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("couples.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "created_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("rule_type", sa.String(32), nullable=False),
        sa.Column("threshold_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("label", sa.String(80), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
    )
    op.create_index("ix_couple_guardrails_couple_id", "couple_guardrails", ["couple_id"])


def downgrade() -> None:
    op.drop_index("ix_couple_guardrails_couple_id", table_name="couple_guardrails")
    op.drop_table("couple_guardrails")
    op.drop_index("ix_couple_milestones_couple_id", table_name="couple_milestones")
    op.drop_table("couple_milestones")
