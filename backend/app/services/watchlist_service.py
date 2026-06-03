import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.watchlist import WatchlistItem
from app.schemas.analyzer import WatchlistCreate, WatchlistItemResponse


async def list_watchlist(db: AsyncSession, user_id: str) -> list[WatchlistItemResponse]:
    """Return the user's watchlist symbols, newest first."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(WatchlistItem)
        .where(WatchlistItem.user_id == user_uuid)
        .order_by(WatchlistItem.created_at.desc())
    )
    return [
        WatchlistItemResponse(
            id=str(item.id),
            symbol=item.symbol,
            company_name=item.company_name,
            created_at=item.created_at,
        )
        for item in result.scalars().all()
    ]


async def add_watchlist(
    db: AsyncSession, user_id: str, data: WatchlistCreate
) -> WatchlistItemResponse:
    """Add a symbol to the watchlist."""
    user_uuid = uuid.UUID(user_id)
    symbol = data.normalized_symbol()
    existing = await db.execute(
        select(WatchlistItem).where(
            WatchlistItem.user_id == user_uuid,
            WatchlistItem.symbol == symbol,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already on watchlist")

    item = WatchlistItem(
        user_id=user_uuid,
        symbol=symbol,
        company_name=data.company_name,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return WatchlistItemResponse(
        id=str(item.id),
        symbol=item.symbol,
        company_name=item.company_name,
        created_at=item.created_at,
    )


async def remove_watchlist(db: AsyncSession, user_id: str, item_id: uuid.UUID) -> None:
    """Remove one watchlist entry."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(WatchlistItem).where(
            WatchlistItem.id == item_id,
            WatchlistItem.user_id == user_uuid,
        )
    )
    item = result.scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Watchlist item not found")
    await db.delete(item)
    await db.commit()
