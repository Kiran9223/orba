"""Portfolio holdings and DCA transactions

Revision ID: 0004
Revises: 0003
Create Date: 2026-06-02

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "holdings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("symbol", sa.String(16), nullable=False),
        sa.Column("company_name", sa.String(128), nullable=True),
        sa.Column("quantity", sa.Numeric(18, 6), nullable=False),
        sa.Column("average_cost", sa.Numeric(12, 4), nullable=False),
        sa.Column(
            "currency_code",
            sa.String(3),
            nullable=False,
            server_default="USD",
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_holdings_user_id", "holdings", ["user_id"])
    op.create_index(
        "ix_holdings_user_symbol_active",
        "holdings",
        ["user_id", "symbol"],
        unique=True,
        postgresql_where=sa.text("deleted_at IS NULL"),
    )

    op.create_table(
        "holding_transactions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("holding_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("symbol", sa.String(16), nullable=False),
        sa.Column("side", sa.String(8), nullable=False),
        sa.Column("quantity", sa.Numeric(18, 6), nullable=False),
        sa.Column("price_per_share", sa.Numeric(12, 4), nullable=False),
        sa.Column("total_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("traded_at", sa.Date(), nullable=False),
        sa.Column("note", sa.String(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["holding_id"], ["holdings.id"], ondelete="CASCADE"),
    )
    op.create_index(
        "ix_holding_transactions_holding_id",
        "holding_transactions",
        ["holding_id"],
    )
    op.create_index(
        "ix_holding_transactions_user_traded",
        "holding_transactions",
        ["user_id", "traded_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_holding_transactions_user_traded", "holding_transactions")
    op.drop_index("ix_holding_transactions_holding_id", "holding_transactions")
    op.drop_table("holding_transactions")
    op.drop_index("ix_holdings_user_symbol_active", "holdings")
    op.drop_index("ix_holdings_user_id", "holdings")
    op.drop_table("holdings")
