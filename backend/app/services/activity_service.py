"""Recent sales events for the Home page, read from the audit log."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AuditLog, Lead
from app.schemas.proposal import ActivityItem
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

STAGE_NAMES = {"new": "New", "qualified": "Qualified", "discovery": "Discovery", "proposal_sent": "Proposal Sent",
               "negotiation": "Negotiation", "won": "Won", "lost": "Lost"}


def _describe(action: str, name: str, details: dict) -> tuple[str, str] | None:
    """(kind, sentence), or None for events not worth showing."""
    if action == "lead.created":
        return "lead", f"Lead added: {name}"
    if action == "lead.updated" and "stage" in details:
        to = details["stage"]["to"]
        return "lead", f"{name} moved to {STAGE_NAMES.get(to, to)}"
    if action == "lead.researched":
        return "research", f"Research brief ready for {name}"
    if action == "lead.scored":
        return "research", f"{name} scored {details.get('fit_score')}/100"
    if action == "lead.call_prep":
        return "call", f"Call prep ready for {name}"
    if action == "interaction.logged" and details.get("type") in ("call", "meeting"):
        return "call", f"{details['type'].title()} logged with {name}"
    if action == "proposal.drafted":
        return "proposal", f"Proposal drafted for {name} – needs review"
    if action == "proposal.approved":
        return "proposal", f"Proposal for {name} approved, ready to send"
    if action == "proposal.rejected":
        return "proposal", f"Proposal for {name} sent back"
    if action == "proposal.sent":
        return "proposal", f"Proposal sent to {name}"
    if action == "email.drafted":
        return "email", f"Follow-up drafted for {name} – needs review"
    if action == "email.approved":
        return "email", f"Email to {name} approved, ready to send"
    if action == "email.sent":
        return "email", f"Email sent to {name}"
    if action == "lead.closed":
        return "lead", f"{name} marked {details.get('outcome', 'closed')}"
    if action == "review.drafted":
        return "review", f"Deal review ready for {name} – needs review"
    if action == "review.approved":
        return "review", f"Review of {name} saved to the company brain"
    return None


def recent(db: Session, limit: int = 6) -> list[ActivityItem]:
    rows = db.scalars(
        select(AuditLog)
        .where(AuditLog.workspace_id == DEFAULT_WORKSPACE_ID, AuditLog.entity_type == "lead")
        .order_by(AuditLog.id.desc())
        .limit(200)
    )
    leads = {l.id: l for l in db.scalars(select(Lead).where(Lead.workspace_id == DEFAULT_WORKSPACE_ID))}
    items: list[ActivityItem] = []
    deleted: set[int] = set()
    for row in rows:  # newest first
        # SQLite reuses ids: anything older than a deletion belongs to the lead that was deleted.
        if row.action == "lead.deleted":
            deleted.add(row.entity_id)
        lead = leads.get(row.entity_id)
        if lead is None or row.entity_id in deleted:
            continue
        details = row.details or {}
        described = _describe(row.action, lead.company_name, details)
        if described is None:
            continue
        link = f"/sales/leads/{lead.id}"
        if described[0] == "proposal" and any(p.id == details.get("proposal_id") for p in lead.proposals):
            link = f"/sales/proposals/{details['proposal_id']}"
        elif described[0] == "email" and any(e.id == details.get("email_id") for e in lead.emails):
            link = f"/sales/emails/{details['email_id']}"
        elif described[0] == "review" and any(r.id == details.get("review_id") for r in lead.reviews):
            link = f"/sales/reviews/{details['review_id']}"
        items.append(ActivityItem(id=row.id, kind=described[0], text=described[1], link=link, at=row.created_at))
        if len(items) == limit:
            break
    return items
