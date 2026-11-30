"""Editing, checking and sending proposals. "Sent" only ever records what the founder did."""

from datetime import datetime, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import Approval, Interaction, Knowledge, Lead, LeadStage, Proposal, ProposalStatus
from app.schemas.common import to_utc
from app.schemas.lead import InteractionIn
from app.schemas.proposal import PastProposalIn, ProposalOut, ProposalSummary, ProposalUpdate
from app.services import approval_service, lead_service
from app.services.approval_service import Conflict
from app.services.privacy import redact
from app.services.proposal_checks import price_problem, rupees, strip_amounts, text_findings
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit, get_workspace

ITEM = "proposal"
# Marking a proposal sent moves a lead forward to Proposal Sent, never backwards.
BEFORE_PROPOSAL = (LeadStage.new, LeadStage.qualified, LeadStage.discovery)


def get(db: Session, proposal_id: int) -> Proposal | None:
    proposal = db.get(Proposal, proposal_id)
    if proposal is None or proposal.lead.workspace_id != DEFAULT_WORKSPACE_ID:
        return None
    return proposal


def review(db: Session, proposal: Proposal) -> tuple[list[str], list[str]]:
    """(blockers, warnings) for the text and price as they are now."""
    settings = get_workspace(db).settings or {}
    blockers, warnings = [], []
    if proposal.amount_inr is None:
        blockers.append("Set the price.")
    elif problem := price_problem(proposal.amount_inr, settings):
        warnings.append(f"Check the price: {problem}.")
    field = rupees(proposal.amount_inr) if proposal.amount_inr is not None else "empty"
    found_blockers, found_warnings = text_findings(
        db, proposal.lead, f"{proposal.title}\n{proposal.content_md}", f" The price field is {field}.")
    return blockers + found_blockers, warnings + found_warnings


def to_out(db: Session, proposal: Proposal) -> ProposalOut:
    blockers, warnings = review(db, proposal)
    waiting = approval_service.pending(db, ITEM, proposal.id)
    newer = db.scalar(
        select(Proposal.id).where(Proposal.lead_id == proposal.lead_id, Proposal.version > proposal.version)
        .order_by(Proposal.version.desc()).limit(1)
    )
    template = db.scalar(select(Knowledge.id).where(
        Knowledge.lead_id == proposal.lead_id, Knowledge.title == _template_title(proposal)).limit(1))
    return ProposalOut(
        **ProposalSummary.model_validate(proposal).model_dump(),
        lead_id=proposal.lead_id, company_name=proposal.lead.company_name,
        draft_md=proposal.draft_md, draft_amount_inr=proposal.draft_amount_inr,
        content_md=proposal.content_md, price_reason=proposal.price_reason, questions=proposal.questions or [],
        revision=proposal.revision, model_used=proposal.model_used, updated_at=proposal.updated_at,
        blockers=blockers, warnings=warnings,
        pending_approval_id=waiting.id if waiting else None,
        last_decision_note=approval_service.rejection_note(db, ITEM, proposal),
        newer_version_id=newer, saved_as_template=template is not None,
    )


def update(db: Session, proposal: Proposal, data: ProposalUpdate) -> Proposal:
    changes = data.model_dump(exclude_unset=True, exclude={"revision"})
    approval_service.edit(db, ITEM, proposal, data.revision, changes)
    return proposal


def withdraw_pending(db: Session, lead: Lead, why: str) -> None:
    """Take a lead's earlier drafts out of the approval queue. Doesn't commit."""
    approval_service.withdraw(db, ITEM, [p.id for p in lead.proposals], why)


def mark_sent(db: Session, proposal: Proposal) -> Proposal:
    if proposal.status != ProposalStatus.approved:
        raise Conflict("Only an approved proposal can be marked as sent.")
    now = datetime.now(timezone.utc)
    lead = proposal.lead
    proposal.status, proposal.sent_at = ProposalStatus.sent, now
    db.add(Interaction(lead_id=lead.id, type="email", occurred_at=now,
                       summary=f"Sent proposal version {proposal.version}: {proposal.title}"))
    lead.last_contact_at = now
    moved = lead.stage in BEFORE_PROPOSAL
    if moved:
        lead.stage = LeadStage.proposal_sent
    audit(db, actor="founder", action="proposal.sent", entity_type="lead", entity_id=lead.id,
          details={"proposal_id": proposal.id, "version": proposal.version, "stage_moved": moved})
    db.commit()
    db.refresh(proposal)
    return proposal


def _activity_note(proposal: Proposal) -> str:
    return f"Sent proposal version {proposal.version}: {proposal.title}"


def record_past(db: Session, lead: Lead, data: PastProposalIn) -> Proposal:
    """Add a proposal sent earlier, with its real date, so reviews see the true timeline. The lead's
    stage is left alone."""
    version = 1 + (db.scalar(select(func.max(Proposal.version)).where(Proposal.lead_id == lead.id)) or 0)
    content = data.content.strip()
    proposal = Proposal(
        lead_id=lead.id, version=version, title=data.title, draft_md=content, content_md=content,
        draft_amount_inr=data.amount_inr, amount_inr=data.amount_inr, status=ProposalStatus.sent,
        sent_at=data.sent_at, recorded=True, questions=[],
    )
    db.add(proposal)
    db.flush()
    lead_service.answer_proposals(db, lead)
    audit(db, actor="founder", action="proposal.recorded", entity_type="lead", entity_id=lead.id,
          details={"proposal_id": proposal.id, "version": version})
    if data.add_to_activity:  # commits everything above with it
        lead_service.add_interaction(db, lead, InteractionIn(
            type="email", summary=_activity_note(proposal), occurred_at=data.sent_at))
    else:
        db.commit()
    db.refresh(proposal)
    return proposal


def remove_recorded(db: Session, proposal: Proposal) -> None:
    """Take back a record entered by mistake, with the activity line it added."""
    if not proposal.recorded:
        raise Conflict("Only a proposal you recorded yourself can be removed.")
    lead = proposal.lead
    note, sent = _activity_note(proposal), to_utc(proposal.sent_at)
    logged = next((i for i in lead.interactions
                   if i.type == "email" and i.summary == note and to_utc(i.occurred_at) == sent), None)
    if logged:
        lead.interactions.remove(logged)
        if lead.last_contact_at and to_utc(lead.last_contact_at) == sent:
            lead.last_contact_at = max(
                (to_utc(i.occurred_at) for i in lead.interactions if i.type != "note"), default=None)
    audit(db, actor="founder", action="proposal.removed", entity_type="lead", entity_id=lead.id,
          details={"proposal_id": proposal.id, "version": proposal.version})
    db.execute(delete(Approval).where(Approval.item_type == ITEM, Approval.item_id == proposal.id))
    lead.proposals.remove(proposal)  # delete-orphan removes the row
    db.flush()
    lead_service.answer_proposals(db, lead)
    db.commit()


def _template_title(proposal: Proposal) -> str:
    return f"{proposal.title} (v{proposal.version})"[:200]


def save_as_template(db: Session, proposal: Proposal) -> Knowledge:
    if proposal.status == ProposalStatus.draft:
        raise Conflict("Approve the proposal before saving it as a template.")
    if not proposal.content_md.strip():
        raise Conflict("There is no text to save. Record the proposal with its text to use it as a template.")
    title = _template_title(proposal)
    existing = db.scalar(select(Knowledge).where(Knowledge.lead_id == proposal.lead_id, Knowledge.title == title))
    if existing:
        return existing
    # Strip what identifies this client now, while we still know it.
    lead = proposal.lead
    names = [n for n in [lead.contact_name, *(c.name for c in lead.contacts)] if n]
    content = redact(proposal.content_md, names)
    for company in {lead.company_name, lead.company_name.removeprefix("Sample: ")}:
        content = content.replace(company, "the client")
    row = Knowledge(workspace_id=DEFAULT_WORKSPACE_ID, kind="proposal", title=title,
                    content=strip_amounts(content)[0], lead_id=lead.id)
    db.add(row)
    audit(db, actor="founder", action="knowledge.added", entity_type="lead", entity_id=lead.id,
          details={"proposal_id": proposal.id})
    db.commit()
    db.refresh(row)
    return row


approval_service.ITEM_TYPES[ITEM] = approval_service.ItemType(
    model=Proposal,
    review=review,
    describe=lambda p: {"title": p.title, "version": p.version, "amount_inr": p.amount_inr,
                        "preview": approval_service.preview(p.content_md)},
    version_of=lambda p: p.version,
)
