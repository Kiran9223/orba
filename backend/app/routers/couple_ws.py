"""WebSocket endpoint for couple real-time sync."""

import uuid

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.core.auth import decode_user_id_from_token
from app.core.database import AsyncSessionLocal
from app.services.couple_service import STATUS_ACTIVE, _get_membership
from app.ws.couple_hub import couple_hub

router = APIRouter(tags=["Couple WebSocket"])


@router.websocket("/couple/ws")
async def couple_websocket(
    websocket: WebSocket,
    token: str = Query(..., description="Supabase JWT"),
) -> None:
    """
    Subscribe to couple events while linked. Messages are JSON:
    {"type": "expense.shared"|"goal.updated"|..., "payload": {...}}
    """
    try:
        user_id = decode_user_id_from_token(token)
    except Exception:
        await websocket.close(code=4401)
        return

    async with AsyncSessionLocal() as db:
        membership = await _get_membership(db, uuid.UUID(user_id))
        if membership is None or membership.couple.status != STATUS_ACTIVE:
            await websocket.close(code=4403)
            return
        couple_id = str(membership.couple_id)

    await couple_hub.connect(couple_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        couple_hub.disconnect(couple_id, websocket)
