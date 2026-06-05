"""Invite code expiry for pending couples

Revision ID: 0011
Revises: 0010
Create Date: 2026-06-01

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: Union[str, None] = "0010"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "couples",
        sa.Column("invite_expires_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.execute(
        """
        UPDATE couples
        SET invite_expires_at = created_at + interval '48 hours'
        WHERE status = 'pending' AND invite_expires_at IS NULL
        """
    )


def downgrade() -> None:
    op.drop_column("couples", "invite_expires_at")
