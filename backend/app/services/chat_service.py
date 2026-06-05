"""Chat sessions and messages with Claude replies."""

import json
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.ai.chat_context import build_financial_context
from app.ai.financial_chat import DAILY_LIMIT, complete_chat, get_calls_remaining, stream_chat
from app.models.chat import ChatMessage, ChatSession
from app.schemas.chat import (
    ChatMessageResponse,
    ChatSendRequest,
    ChatSendResponse,
    ChatSessionCreate,
    ChatSessionResponse,
)

SUGGESTED_QUESTIONS = [
    "How is my spending this month?",
    "What's my net worth breakdown?",
    "Which holding is doing best?",
    "Where am I overspending vs last month?",
    "How can I improve my savings rate?",
]


def _session_response(session: ChatSession, message_count: int = 0) -> ChatSessionResponse:
    return ChatSessionResponse(
        id=str(session.id),
        title=session.title,
        created_at=session.created_at,
        updated_at=session.updated_at,
        message_count=message_count,
    )


def _message_response(msg: ChatMessage) -> ChatMessageResponse:
    return ChatMessageResponse(
        id=str(msg.id),
        role=msg.role,
        content=msg.content,
        created_at=msg.created_at,
    )


async def list_sessions(db: AsyncSession, user_id: str) -> list[ChatSessionResponse]:
    """List chat sessions for the user, newest first."""
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(ChatSession, func.count(ChatMessage.id).label("cnt"))
        .outerjoin(ChatMessage, ChatMessage.session_id == ChatSession.id)
        .where(ChatSession.user_id == user_uuid)
        .group_by(ChatSession.id)
        .order_by(ChatSession.updated_at.desc())
        .limit(30)
    )
    out: list[ChatSessionResponse] = []
    for row in result.all():
        session, cnt = row[0], row[1]
        out.append(_session_response(session, int(cnt or 0)))
    return out


async def create_session(
    db: AsyncSession, user_id: str, data: ChatSessionCreate | None = None
) -> ChatSessionResponse:
    """Create an empty chat session."""
    user_uuid = uuid.UUID(user_id)
    title = (data.title if data and data.title else "New chat").strip()[:120] or "New chat"
    session = ChatSession(user_id=user_uuid, title=title)
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return _session_response(session, 0)


async def get_session_messages(
    db: AsyncSession, user_id: str, session_id: uuid.UUID
) -> list[ChatMessageResponse]:
    """Return all messages in a session."""
    session = await _get_user_session(db, user_id, session_id)
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at.asc())
    )
    return [_message_response(m) for m in result.scalars().all()]


async def _get_user_session(
    db: AsyncSession, user_id: str, session_id: uuid.UUID
) -> ChatSession:
    user_uuid = uuid.UUID(user_id)
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == user_uuid,
        )
    )
    session = result.scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Chat session not found")
    return session


def _title_from_message(content: str) -> str:
    t = content.strip().replace("\n", " ")
    return (t[:57] + "…") if len(t) > 60 else t or "New chat"


async def send_message(
    db: AsyncSession,
    user_id: str,
    session_id: uuid.UUID,
    data: ChatSendRequest,
) -> ChatSendResponse:
    """Persist user message, call Claude with context, persist assistant reply."""
    session = await _get_user_session(db, user_id, session_id)
    content = data.content.strip()

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at.asc())
    )
    prior = list(result.scalars().all())
    history = [(m.role, m.content) for m in prior if m.role in ("user", "assistant")]

    user_msg = ChatMessage(session_id=session.id, role="user", content=content)
    db.add(user_msg)

    if session.title == "New chat" and not prior:
        session.title = _title_from_message(content)

    context = await build_financial_context(db, user_id)
    try:
        assistant_text, remaining = await complete_chat(user_id, context, history, content)
    except ValueError as e:
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_503, detail=str(e)) from e

    assistant_msg = ChatMessage(
        session_id=session.id, role="assistant", content=assistant_text
    )
    db.add(assistant_msg)
    session.updated_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(user_msg)
    await db.refresh(assistant_msg)

    return ChatSendResponse(
        user_message=_message_response(user_msg),
        assistant_message=_message_response(assistant_msg),
        calls_remaining=remaining,
        calls_limit=DAILY_LIMIT,
    )


async def stream_message(
    db: AsyncSession,
    user_id: str,
    session_id: uuid.UUID,
    data: ChatSendRequest,
):
    """
    Async generator of NDJSON for streaming. Saves messages after stream completes.
    Caller must iterate and handle persistence in router after full text assembled — 
    simplified: stream in router with pre-save user msg and post-save assistant.
    """
    session = await _get_user_session(db, user_id, session_id)
    content = data.content.strip()

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at.asc())
    )
    prior = list(result.scalars().all())
    history = [(m.role, m.content) for m in prior if m.role in ("user", "assistant")]

    user_msg = ChatMessage(session_id=session.id, role="user", content=content)
    db.add(user_msg)
    if session.title == "New chat" and not prior:
        session.title = _title_from_message(content)
    await db.commit()
    await db.refresh(user_msg)

    context = await build_financial_context(db, user_id)
    full_parts: list[str] = []

    try:
        async for line in stream_chat(user_id, context, history, content):
            yield line
            try:
                import json

                obj = json.loads(line)
                if obj.get("type") == "token":
                    full_parts.append(obj.get("text", ""))
            except json.JSONDecodeError:
                pass
    except ValueError as e:
        yield json.dumps({"type": "error", "detail": str(e)}) + "\n"
        return

    assistant_text = "".join(full_parts).strip() or "No response."
    assistant_msg = ChatMessage(
        session_id=session.id, role="assistant", content=assistant_text
    )
    db.add(assistant_msg)
    session.updated_at = datetime.now(timezone.utc)
    await db.commit()


async def get_usage(user_id: str) -> tuple[int, int]:
    """Return (calls_remaining, calls_limit)."""
    return await get_calls_remaining(user_id), DAILY_LIMIT
