"""Daily picks batches and picks

Revision ID: 0006
Revises: 0005
Create Date: 2026-06-02

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "daily_pick_batches",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("pick_date", sa.Date(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.UniqueConstraint("pick_date", name="uq_daily_pick_batches_date"),
    )
    op.create_index("ix_daily_pick_batches_date", "daily_pick_batches", ["pick_date"])

    op.create_table(
        "daily_picks",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "batch_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("daily_pick_batches.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("rank", sa.Integer(), nullable=False),
        sa.Column("symbol", sa.String(16), nullable=False),
        sa.Column("company_name", sa.String(128), nullable=True),
        sa.Column("sector", sa.String(64), nullable=True),
        sa.Column("score", sa.Float(), nullable=False),
        sa.Column("price_at_pick", sa.Numeric(14, 4), nullable=True),
        sa.Column("pe_ratio", sa.Float(), nullable=True),
        sa.Column("momentum_pct", sa.Float(), nullable=True),
        sa.Column("rationale", sa.Text(), nullable=True),
        sa.Column("return_since_pick_pct", sa.Float(), nullable=True),
        sa.Column("return_computed_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint("batch_id", "symbol", name="uq_daily_picks_batch_symbol"),
    )
    op.create_index("ix_daily_picks_batch_id", "daily_picks", ["batch_id"])


def downgrade() -> None:
    op.drop_index("ix_daily_picks_batch_id", table_name="daily_picks")
    op.drop_table("daily_picks")
    op.drop_index("ix_daily_pick_batches_date", table_name="daily_pick_batches")
    op.drop_table("daily_pick_batches")
