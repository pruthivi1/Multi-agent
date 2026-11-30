"""Editing, approving and sending proposals. "Sent" only ever records what the founder did."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Approval, ApprovalStatus, Interaction, Knowledge, Lead, LeadStage, Proposal, ProposalStatus
from app.schemas.proposal import ApprovalOut, ProposalOut, ProposalSummary, ProposalUpdate
from app.services.privacy import redact
from app.services.proposal_checks import (
    AMOUNT,
    PLACEHOLDER,
    RIVALS,
    TIMELINE,
    other_clients_named,
    price_problem,
    rupees,
    strip_amounts,
)
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit, get_workspace

# Marking a proposal sent moves a lead forward to Proposal Sent, never backwards.
BEFORE_PROPOSAL = (LeadStage.new, LeadStage.qualified, LeadStage.discovery)
LOCKED = (ProposalStatus.sent, ProposalStatus.accepted, ProposalStatus.rejected)


class Conflict(Exception):
    """The request doesn't fit the proposal's current state."""


def get(db: Session, proposal_id: int) -> Proposal | None:
    proposal = db.get(Proposal, proposal_id)
    if proposal is None or proposal.lead.workspace_id != DEFAULT_WORKSPACE_ID:
        return None
    return proposal


def review(db: Session, proposal: Proposal) -> tuple[list[str], list[str]]:
    """(blockers, warnings) for the text and price as they are now."""
    text = f"{proposal.title}\n{proposal.content_md}"
    settings = get_workspace(db).settings or {}
    blockers, warnings = [], []
    if proposal.amount_inr is None:
        blockers.append("Set the price.")
    elif problem := price_problem(proposal.amount_inr, settings):
        warnings.append(f"Check the price: {problem}.")
    if left := sorted(set(PLACEHOLDER.findall(text))):
        blockers.append(f"Replace the placeholder text: {', '.join(left)}.")

    stated = [m.group(0).strip() for m in AMOUNT.finditer(text)]
    if stated:
        field = rupees(proposal.amount_inr) if proposal.amount_inr is not None else "empty"
        warnings.append(f"The text mentions money ({', '.join(stated[:5])}). The price field is {field}.")
    if promised := list(dict.fromkeys(m.group(0) for m in TIMELINE.finditer(text))):
        warnings.append(f"The text mentions timing ({', '.join(promised[:5])}). Only promise dates you can keep.")
    if rivals := list(dict.fromkeys(m.group(0).lower() for m in RIVALS.finditer(text))):
        warnings.append(f"The text talks about others the client may be considering ({', '.join(rivals)}). "
                        "The client reads this.")
    others = db.scalars(select(Lead.company_name).where(
        Lead.workspace_id == DEFAULT_WORKSPACE_ID, Lead.id != proposal.lead_id,
        Lead.company_name != proposal.lead.company_name))
    if named := other_clients_named(text, list(others)):
        warnings.append(f"The text names another lead: {', '.join(named)}.")
    return blockers, warnings


def _pending(db: Session, proposal_id: int) -> Approval | None:
    return db.scalar(select(Approval).where(
        Approval.item_type == "proposal", Approval.item_id == proposal_id,
        Approval.status == ApprovalStatus.pending))


def to_out(db: Session, proposal: Proposal) -> ProposalOut:
    blockers, warnings = review(db, proposal)
    pending = _pending(db, proposal.id)
    rejected = db.scalar(
        select(Approval)
        .where(Approval.item_type == "proposal", Approval.item_id == proposal.id,
               Approval.status == ApprovalStatus.rejected)
        .order_by(Approval.id.desc()).limit(1)
    )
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
        pending_approval_id=pending.id if pending else None,
        # Only relevant while the rejected text is still waiting to be changed.
        last_decision_note=(rejected.note or "No reason given")
        if rejected and not pending and proposal.status == ProposalStatus.draft else None,
        newer_version_id=newer, saved_as_template=template is not None,
    )


def update(db: Session, proposal: Proposal, data: ProposalUpdate) -> Proposal:
    if proposal.status in LOCKED:
        raise Conflict("A sent proposal can't be changed. Draft a new version instead.")
    if data.revision != proposal.revision:
        raise Conflict("This proposal was changed somewhere else. Reload it before saving.")
    changes = {k: v for k, v in data.model_dump(exclude_unset=True, exclude={"revision"}).items()
               if v != getattr(proposal, k)}
    if not changes:
        return proposal
    for field, value in changes.items():
        setattr(proposal, field, value)
    proposal.revision += 1
    revoked = proposal.status == ProposalStatus.approved
    if revoked:  # the approval was for the previous text
        proposal.status, proposal.approved_at = ProposalStatus.draft, None
    if _pending(db, proposal.id) is None:
        db.add(Approval(workspace_id=DEFAULT_WORKSPACE_ID, item_type="proposal", item_id=proposal.id))
    audit(db, actor="founder", action="proposal.edited", entity_type="lead", entity_id=proposal.lead_id,
          details={"proposal_id": proposal.id, "fields": sorted(changes), "approval_revoked": revoked})
    db.commit()
    db.refresh(proposal)
    return proposal


def withdraw_pending(db: Session, lead: Lead, why: str) -> None:
    """Take a lead's earlier drafts out of the approval queue. Doesn't commit."""
    ids = [p.id for p in lead.proposals]
    if not ids:
        return
    for approval in db.scalars(select(Approval).where(
            Approval.item_type == "proposal", Approval.item_id.in_(ids),
            Approval.status == ApprovalStatus.pending)):
        approval.status, approval.note = ApprovalStatus.withdrawn, why
        approval.decided_at = datetime.now(timezone.utc)


def decide(db: Session, approval: Approval, approve: bool, revision: int, note: str | None) -> Approval:
    proposal = db.get(Proposal, approval.item_id)
    if proposal is None:
        raise Conflict("The proposal no longer exists.")
    if approval.status != ApprovalStatus.pending:
        raise Conflict(f"This was already {approval.status.value}.")
    if revision != proposal.revision:
        raise Conflict("The proposal changed after you opened it. Check the new text first.")
    if approve:
        blockers, _ = review(db, proposal)
        if blockers:
            raise Conflict("Not ready to approve. " + " ".join(blockers))
    now = datetime.now(timezone.utc)
    approval.status = ApprovalStatus.approved if approve else ApprovalStatus.rejected
    approval.note, approval.decided_at = (note or "").strip() or None, now
    if approve:
        proposal.status, proposal.approved_at = ProposalStatus.approved, now
    audit(db, actor="founder", action=f"proposal.{approval.status.value}", entity_type="lead",
          entity_id=proposal.lead_id, details={"proposal_id": proposal.id, "version": proposal.version})
    db.commit()
    return approval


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


def _template_title(proposal: Proposal) -> str:
    return f"{proposal.title} (v{proposal.version})"[:200]


def save_as_template(db: Session, proposal: Proposal) -> Knowledge:
    if proposal.status == ProposalStatus.draft:
        raise Conflict("Approve the proposal before saving it as a template.")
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


def approval_out(db: Session, approval: Approval) -> ApprovalOut | None:
    proposal = db.get(Proposal, approval.item_id) if approval.item_type == "proposal" else None
    if proposal is None:
        return None
    blockers, warnings = review(db, proposal) if approval.status == ApprovalStatus.pending else ([], [])
    plain = " ".join(line.lstrip("#-* ").strip() for line in proposal.content_md.splitlines()
                     if line.strip() and not line.startswith("#"))
    return ApprovalOut(
        id=approval.id, item_type="proposal", status=approval.status, note=approval.note,
        created_at=approval.created_at, decided_at=approval.decided_at, proposal_id=proposal.id,
        lead_id=proposal.lead_id, company_name=proposal.lead.company_name, version=proposal.version,
        revision=proposal.revision, title=proposal.title, amount_inr=proposal.amount_inr,
        preview=plain[:280] + ("…" if len(plain) > 280 else ""), blockers=blockers, warnings=warnings,
    )
