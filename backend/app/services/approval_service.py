"""The founder's decision gate, shared by everything an agent drafts (proposals and emails).

An item type registers how to load an item, check it and describe it. The rules are the same for
all of them: an approval applies to one revision of the text, editing withdraws it, and nothing
is ever sent from here.
"""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Approval, ApprovalStatus
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit


class Conflict(Exception):
    """The request doesn't fit the item's current state."""


@dataclass
class ItemType:
    model: type  # has id, lead_id, lead, status, revision, approved_at
    review: Callable  # (db, item) -> (blockers, warnings)
    describe: Callable  # item -> fields for the approval queue
    version_of: Callable  # item -> text used in the activity log
    on_approve: Callable | None = None  # (db, item): what approval does beyond marking it
    on_revoke: Callable | None = None  # (db, item): undo that when the approved text is edited


ITEM_TYPES: dict[str, ItemType] = {}


def pending(db: Session, item_type: str, item_id: int) -> Approval | None:
    return db.scalar(select(Approval).where(
        Approval.item_type == item_type, Approval.item_id == item_id,
        Approval.status == ApprovalStatus.pending))


def submit(db: Session, item_type: str, item_id: int, source_task_id: int | None = None) -> None:
    """Make sure the item is waiting in the queue. Doesn't commit."""
    if pending(db, item_type, item_id) is None:
        db.add(Approval(workspace_id=DEFAULT_WORKSPACE_ID, item_type=item_type, item_id=item_id,
                        source_task_id=source_task_id))


def withdraw(db: Session, item_type: str, item_ids: list[int], why: str) -> None:
    """Take earlier drafts out of the queue. Doesn't commit."""
    if not item_ids:
        return
    for approval in db.scalars(select(Approval).where(
            Approval.item_type == item_type, Approval.item_id.in_(item_ids),
            Approval.status == ApprovalStatus.pending)):
        approval.status, approval.note = ApprovalStatus.withdrawn, why
        approval.decided_at = datetime.now(timezone.utc)


def rejection_note(db: Session, item_type: str, item) -> str | None:
    """Why the founder rejected this, while the rejected text is still waiting to be changed."""
    if item.status.value != "draft" or pending(db, item_type, item.id):
        return None
    rejected = db.scalar(
        select(Approval)
        .where(Approval.item_type == item_type, Approval.item_id == item.id,
               Approval.status == ApprovalStatus.rejected)
        .order_by(Approval.id.desc()).limit(1))
    return (rejected.note or "No reason given") if rejected else None


def edit(db: Session, item_type: str, item, revision: int, changes: dict) -> None:
    """Apply the founder's changes. An approval was for the old text, so it is withdrawn."""
    if item.status.value not in ("draft", "approved"):
        raise Conflict("Something already sent can't be changed. Draft a new version instead.")
    if revision != item.revision:
        raise Conflict("This was changed somewhere else. Reload it before saving.")
    changes = {k: v for k, v in changes.items() if v != getattr(item, k)}
    if not changes:
        return
    for field, value in changes.items():
        setattr(item, field, value)
    item.revision += 1
    revoked = item.status.value == "approved"
    if revoked:
        item.status, item.approved_at = type(item.status).draft, None
        if undo := ITEM_TYPES[item_type].on_revoke:
            undo(db, item)
    submit(db, item_type, item.id)
    audit(db, actor="founder", action=f"{item_type}.edited", entity_type="lead", entity_id=item.lead_id,
          details={f"{item_type}_id": item.id, "fields": sorted(changes), "approval_revoked": revoked})
    db.commit()
    db.refresh(item)


def decide(db: Session, approval: Approval, approve: bool, revision: int, note: str | None) -> Approval:
    kind = ITEM_TYPES[approval.item_type]
    item = db.get(kind.model, approval.item_id)
    if item is None:
        raise Conflict("The draft no longer exists.")
    if approval.status != ApprovalStatus.pending:
        raise Conflict(f"This was already {approval.status.value}.")
    if revision != item.revision:
        raise Conflict("The draft changed after you opened it. Check the new text first.")
    if approve:
        blockers, _ = kind.review(db, item)
        if blockers:
            raise Conflict("Not ready to approve. " + " ".join(blockers))
    now = datetime.now(timezone.utc)
    approval.status = ApprovalStatus.approved if approve else ApprovalStatus.rejected
    approval.note, approval.decided_at = (note or "").strip() or None, now
    if approve:
        item.status, item.approved_at = type(item.status).approved, now
        if kind.on_approve:
            kind.on_approve(db, item)
    audit(db, actor="founder", action=f"{approval.item_type}.{approval.status.value}", entity_type="lead",
          entity_id=item.lead_id,
          details={f"{approval.item_type}_id": item.id, "version": kind.version_of(item)})
    db.commit()
    return approval


def preview(text: str, length: int = 280) -> str:
    plain = " ".join(line.lstrip("#-* ").strip() for line in text.splitlines()
                     if line.strip() and not line.startswith("#"))
    return plain[:length] + ("…" if len(plain) > length else "")


def to_out(db: Session, approval: Approval) -> dict | None:
    kind = ITEM_TYPES.get(approval.item_type)
    item = db.get(kind.model, approval.item_id) if kind else None
    if item is None:
        return None
    blockers, warnings = kind.review(db, item) if approval.status == ApprovalStatus.pending else ([], [])
    return {
        "id": approval.id, "item_type": approval.item_type, "item_id": item.id, "status": approval.status,
        "note": approval.note, "created_at": approval.created_at, "decided_at": approval.decided_at,
        "lead_id": item.lead_id, "company_name": item.lead.company_name, "revision": item.revision,
        "blockers": blockers, "warnings": warnings, **kind.describe(item),
    }
