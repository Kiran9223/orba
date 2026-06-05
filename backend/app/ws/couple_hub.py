"""In-memory WebSocket hub for couple real-time sync."""

import logging

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class CoupleConnectionHub:
    """Maps couple_id -> open WebSocket connections."""

    def __init__(self) -> None:
        self._rooms: dict[str, set[WebSocket]] = {}

    async def connect(self, couple_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._rooms.setdefault(couple_id, set()).add(websocket)

    def disconnect(self, couple_id: str, websocket: WebSocket) -> None:
        room = self._rooms.get(couple_id)
        if not room:
            return
        room.discard(websocket)
        if not room:
            del self._rooms[couple_id]

    async def broadcast(self, couple_id: str, message: dict) -> None:
        room = list(self._rooms.get(couple_id, set()))
        for ws in room:
            try:
                await ws.send_json(message)
            except Exception as e:
                logger.debug("ws send failed: %s", e)
                self.disconnect(couple_id, ws)


couple_hub = CoupleConnectionHub()
