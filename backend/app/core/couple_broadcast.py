"""Fire-and-forget couple WebSocket events to linked partners."""

import logging
import uuid

logger = logging.getLogger(__name__)


async def broadcast_couple_event(
    couple_id: uuid.UUID | str,
    event_type: str,
    payload: dict | None = None,
) -> None:
    """Notify all sockets subscribed to this couple."""
    try:
        from app.ws.couple_hub import couple_hub

        await couple_hub.broadcast(
            str(couple_id),
            {"type": event_type, "payload": payload or {}},
        )
    except Exception as e:
        logger.warning("couple broadcast %s: %s", event_type, e)
