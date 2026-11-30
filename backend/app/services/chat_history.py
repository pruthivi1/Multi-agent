"""Saving and reading chat conversations. They stay in the local database."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ChatConversation, ChatMessage
from app.models.workspace import utcnow
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

MAX_LISTED = 50
TITLE_CHARS = 60


def get(db: Session, conversation_id: int) -> ChatConversation | None:
    row = db.get(ChatConversation, conversation_id)
    return row if row and row.workspace_id == DEFAULT_WORKSPACE_ID else None


def recent(db: Session) -> list[ChatConversation]:
    return list(db.scalars(
        select(ChatConversation)
        .where(ChatConversation.workspace_id == DEFAULT_WORKSPACE_ID)
        .order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc())
        .limit(MAX_LISTED)
    ))


def start(db: Session, first_message: str) -> ChatConversation:
    """Doesn't commit."""
    title = " ".join(first_message.split())
    if len(title) > TITLE_CHARS:
        title = title[:TITLE_CHARS].rstrip() + "…"
    conversation = ChatConversation(workspace_id=DEFAULT_WORKSPACE_ID, title=title)
    db.add(conversation)
    db.flush()
    return conversation


def add(db: Session, conversation: ChatConversation, role: str, content: str, tools: list | None = None,
        error: str | None = None) -> ChatMessage:
    """Doesn't commit."""
    row = ChatMessage(conversation_id=conversation.id, role=role, content=content, tools=tools or [],
                      error=error)
    db.add(row)
    conversation.updated_at = utcnow()
    db.flush()
    return row


def finish(db: Session, message_id: int, content: str, tools: list, error: str | None) -> None:
    """Fill in a reply once it has ended. Nothing happens if its conversation was deleted meanwhile.
    Doesn't commit."""
    row = db.get(ChatMessage, message_id)
    if row is None:
        return
    row.content, row.tools, row.error = content, list(tools), error
    db.get(ChatConversation, row.conversation_id).updated_at = utcnow()


def messages(db: Session, conversation_id: int) -> list[ChatMessage]:
    return list(db.scalars(
        select(ChatMessage).where(ChatMessage.conversation_id == conversation_id).order_by(ChatMessage.id)
    ))


def remove(db: Session, conversation: ChatConversation) -> None:
    db.delete(conversation)
    db.commit()
