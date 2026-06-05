from datetime import datetime

from pydantic import BaseModel, Field


class ChatSessionCreate(BaseModel):
    title: str | None = Field(None, max_length=120)


class ChatSessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0


class ChatMessageResponse(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime


class ChatSendRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)
    stream: bool = False


class ChatSendResponse(BaseModel):
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse
    calls_remaining: int
    calls_limit: int = 10


class SuggestedQuestionsResponse(BaseModel):
    questions: list[str]
