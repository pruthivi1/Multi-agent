"""Follow-up emails: assembling, checking, editing and recording that the founder sent them."""

import re
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EmailDraft, EmailStatus, Interaction, Lead
from app.schemas.proposal import EmailOut, EmailSummary, EmailUpdate
from app.services import approval_service
from app.services.approval_service import Conflict
from app.services.proposal_checks import text_findings
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit

ITEM = "email"
_GREETING = re.compile(r"^(?:hi|hello|hey|dear)\b[^.!?\n]{0,60}[,:!]?$", re.IGNORECASE)
_SIGN_OFF = re.compile(r"^(?:best|best regards|warm regards|kind regards|regards|thanks|many thanks|thank you|"
                       r"cheers|sincerely|looking forward)[,!.]?$", re.IGNORECASE)


def primary_contact(lead: Lead) -> str | None:
    if lead.contact_name:
        return lead.contact_name
    ordered = sorted(lead.contacts, key=lambda c: (not c.is_decision_maker, c.id))
    return ordered[0].name if ordered else None


def assemble(lead: Lead, model_body: str, sender: str) -> str:
    """The model writes the message. The greeting and sign-off are added here, so no name has to
    be sent to a model."""
    lines = [line.rstrip() for line in model_body.strip().splitlines()]
    if lines and _GREETING.match(lines[0].strip()):
        lines = lines[1:]
    for i, line in enumerate(lines):
        if _SIGN_OFF.match(line.strip()):
            lines = lines[:i]
            break
    name = primary_contact(lead)
    greeting = f"Hi {name.split()[0]}," if name else "Hello,"
    return f"{greeting}\n\n" + "\n".join(lines).strip() + f"\n\nBest regards,\n{sender}"


def get(db: Session, email_id: int) -> EmailDraft | None:
    email = db.get(EmailDraft, email_id)
    if email is None or email.lead.workspace_id != DEFAULT_WORKSPACE_ID:
        return None
    return email


def review(db: Session, email: EmailDraft) -> tuple[list[str], list[str]]:
    blockers, warnings = text_findings(db, email.lead, f"{email.subject}\n{email.body}")
    if not recipient(email.lead):
        warnings.append("No email address is saved for this lead.")
    return blockers, warnings


def recipient(lead: Lead) -> str | None:
    if lead.email:
        return lead.email
    name = primary_contact(lead)
    return next((c.email for c in lead.contacts if c.email and c.name == name), None)


def to_out(db: Session, email: EmailDraft) -> EmailOut:
    blockers, warnings = review(db, email)
    waiting = approval_service.pending(db, ITEM, email.id)
    newer = db.scalar(select(EmailDraft.id).where(EmailDraft.lead_id == email.lead_id, EmailDraft.id > email.id)
                      .order_by(EmailDraft.id.desc()).limit(1))
    return EmailOut(
        **EmailSummary.model_validate(email).model_dump(),
        lead_id=email.lead_id, company_name=email.lead.company_name, recipient=recipient(email.lead),
        draft_subject=email.draft_subject, draft_body=email.draft_body, body=email.body,
        questions=email.questions or [], revision=email.revision, model_used=email.model_used,
        blockers=blockers, warnings=warnings, pending_approval_id=waiting.id if waiting else None,
        last_decision_note=approval_service.rejection_note(db, ITEM, email), newer_id=newer,
    )


def update(db: Session, email: EmailDraft, data: EmailUpdate) -> EmailDraft:
    approval_service.edit(db, ITEM, email, data.revision,
                          data.model_dump(exclude_unset=True, exclude={"revision"}))
    return email


def mark_sent(db: Session, email: EmailDraft) -> EmailDraft:
    """Records the contact, which restarts the 3-day follow-up clock."""
    if email.status != EmailStatus.approved:
        raise Conflict("Only an approved email can be marked as sent.")
    now = datetime.now(timezone.utc)
    lead = email.lead
    email.status, email.sent_at = EmailStatus.sent, now
    db.add(Interaction(lead_id=lead.id, type="email", occurred_at=now, summary=f"Sent email: {email.subject}"))
    lead.last_contact_at = now
    lead.next_follow_up_at = None  # whatever the reminder was for, you have now written
    audit(db, actor="founder", action="email.sent", entity_type="lead", entity_id=lead.id,
          details={"email_id": email.id})
    db.commit()
    db.refresh(email)
    return email


approval_service.ITEM_TYPES[ITEM] = approval_service.ItemType(
    model=EmailDraft,
    review=review,
    describe=lambda e: {"title": e.subject, "version": None, "amount_inr": None,
                        "preview": approval_service.preview(e.body)},
    version_of=lambda e: None,
)
