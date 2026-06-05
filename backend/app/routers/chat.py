import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.chat import (
    ChatMessageResponse,
    ChatSendRequest,
    ChatSendResponse,
    ChatSessionCreate,
    ChatSessionResponse,
    SuggestedQuestionsResponse,
)
from app.services import chat_service

router = APIRouter(prefix="/chat", tags=["Financial chat"])


@router.get("/suggested-questions", response_model=SuggestedQuestionsResponse)
async def suggested_questions(
    _user_id: str = Depends(get_current_user),
) -> SuggestedQuestionsResponse:
    return SuggestedQuestionsResponse(questions=chat_service.SUGGESTED_QUESTIONS)


@router.get("/usage")
async def chat_usage(user_id: str = Depends(get_current_user)) -> dict:
    remaining, limit = await chat_service.get_usage(user_id)
    return {"calls_remaining": remaining, "calls_limit": limit}


@router.get("/sessions", response_model=list[ChatSessionResponse])
async def list_sessions(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[ChatSessionResponse]:
    return await chat_service.list_sessions(db, user_id)


@router.post("/sessions", response_model=ChatSessionResponse, status_code=201)
async def create_session(
    data: ChatSessionCreate | None = None,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> ChatSessionResponse:
    return await chat_service.create_session(db, user_id, data)


@router.get("/sessions/{session_id}/messages", response_model=list[ChatMessageResponse])
async def session_messages(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[ChatMessageResponse]:
    return await chat_service.get_session_messages(db, user_id, session_id)


@router.post("/sessions/{session_id}/messages", response_model=ChatSendResponse)
async def send_message(
    session_id: uuid.UUID,
    data: ChatSendRequest,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> ChatSendResponse:
    if data.stream:
        raise HTTPException(status_code=400, detail="POST .../messages/stream for streaming")
    return await chat_service.send_message(db, user_id, session_id, data)


@router.post("/sessions/{session_id}/messages/stream")
async def send_message_stream(
    session_id: uuid.UUID,
    data: ChatSendRequest,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    """NDJSON stream: meta, token lines, done."""

    async def body():
        async for line in chat_service.stream_message(db, user_id, session_id, data):
            yield line

    return StreamingResponse(body(), media_type="application/x-ndjson")
