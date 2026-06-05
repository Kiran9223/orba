"""Couples and members for partner linking

Revision ID: 0009
Revises: 0008
Create Date: 2026-06-01

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0009"
down_revision: Union[str, None] = "0008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "couples",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("invite_code", sa.String(8), nullable=False),
        sa.Column("status", sa.String(16), nullable=False, server_default="pending"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("linked_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("invite_code", name="uq_couples_invite_code"),
    )
    op.create_index("ix_couples_invite_code", "couples", ["invite_code"])

    op.create_table(
        "couple_members",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "couple_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("couples.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "joined_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.UniqueConstraint("user_id", name="uq_couple_members_user_id"),
        sa.UniqueConstraint("couple_id", "user_id", name="uq_couple_members_couple_user"),
    )
    op.create_index("ix_couple_members_couple_id", "couple_members", ["couple_id"])


def downgrade() -> None:
    op.drop_index("ix_couple_members_couple_id", table_name="couple_members")
    op.drop_table("couple_members")
    op.drop_index("ix_couples_invite_code", table_name="couples")
    op.drop_table("couples")
