"""Streaming chat with the CRO agent (server-sent events), and past conversations."""

import json

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from app.agent.chat import chat_events
from app.agent.runs import runs_today
from app.core.config import get_settings
from app.core.database import get_db
from app.models import ChatConversation
from app.schemas.common import UtcDatetime
from app.services import chat_history

router = APIRouter(prefix="/sales/agent", tags=["CRO agent chat"])


class ChatIn(BaseModel):
    message: str = Field(max_length=4000)
    conversation_id: int | None = None  # None starts a new conversation

    @field_validator("message")
    @classmethod
    def _not_blank(cls, value):
        if not value.strip():
            raise ValueError("cannot be empty")
        return value.strip()


class ConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    updated_at: UtcDatetime


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    tools: list[dict]
    error: str | None
    created_at: UtcDatetime


class ConversationOut(ConversationSummary):
    messages: list[MessageOut]


def _or_404(conversation_id: int, db: Session) -> ChatConversation:
    conversation = chat_history.get(db, conversation_id)
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.post("/chat")
def chat(data: ChatIn, db: Session = Depends(get_db)):
    """Each event is a JSON object: conversation first, then thinking, text, tool, error, and done."""
    if data.conversation_id is not None:
        _or_404(data.conversation_id, db)
    limit = get_settings().chat_daily_limit
    if runs_today(db, chat=True) >= limit:
        raise HTTPException(status_code=429, detail=f"Daily chat limit ({limit}) reached. Raise CHAT_DAILY_LIMIT in "
                                                    ".env if needed.")
    reply = chat_events(data.message, data.conversation_id)
    events = (f"data: {json.dumps(event, ensure_ascii=False)}\n\n" for event in reply)
    # When the browser stops listening, nothing else closes the reply, and closing it is what saves it.
    return StreamingResponse(events, media_type="text/event-stream", background=BackgroundTask(reply.close),
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.get("/chats", response_model=list[ConversationSummary])
def list_conversations(db: Session = Depends(get_db)):
    return chat_history.recent(db)


@router.get("/chats/{conversation_id}", response_model=ConversationOut)
def get_conversation(conversation_id: int, db: Session = Depends(get_db)):
    conversation = _or_404(conversation_id, db)
    return ConversationOut(
        **ConversationSummary.model_validate(conversation).model_dump(),
        messages=chat_history.messages(db, conversation_id),
    )


@router.delete("/chats/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: int, db: Session = Depends(get_db)):
    chat_history.remove(db, _or_404(conversation_id, db))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
