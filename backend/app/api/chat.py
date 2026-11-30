"""Streaming chat with the CRO agent (server-sent events)."""

import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.agent.chat import chat_events
from app.agent.runs import runs_today
from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(prefix="/sales/agent", tags=["CRO agent chat"])


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12_000)


class ChatIn(BaseModel):
    message: str = Field(max_length=4000)
    history: list[ChatMessage] = Field(default=[], max_length=40)  # earlier turns, oldest first

    @field_validator("message")
    @classmethod
    def _not_blank(cls, value):
        if not value.strip():
            raise ValueError("cannot be empty")
        return value.strip()


@router.post("/chat")
def chat(data: ChatIn, db: Session = Depends(get_db)):
    """Each event is a JSON object: thinking, text, tool, error, and done at the end."""
    limit = get_settings().chat_daily_limit
    if runs_today(db, chat=True) >= limit:
        raise HTTPException(status_code=429, detail=f"Daily chat limit ({limit}) reached. Raise CHAT_DAILY_LIMIT in "
                                                    ".env if needed.")
    history = [m.model_dump() for m in data.history]
    events = (f"data: {json.dumps(event, ensure_ascii=False)}\n\n" for event in chat_events(data.message, history))
    return StreamingResponse(events, media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
