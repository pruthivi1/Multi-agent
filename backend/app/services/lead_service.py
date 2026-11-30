from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher

from sqlalchemy import delete as sql_delete
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models import (
    AgentTask,
    AgentTaskStatus,
    Approval,
    ApprovalStatus,
    DealReview,
    EmailDraft,
    Interaction,
    Knowledge,
    Lead,
    LeadContact,
    LeadStage,
    Proposal,
    ProposalStatus,
    ReviewStatus,
)
from app.models.sales import OPEN_STAGES
from app.schemas.agent import AgentTaskOut
from app.schemas.common import to_utc
from app.schemas.lead import (
    CallPrepOut,
    ContactIn,
    FitAssessment,
    InteractionIn,
    LeadCreate,
    LeadDetail,
    LeadOut,
    LeadUpdate,
    NegotiationOut,
    PipelineSummary,
    ProposalMetrics,
    ResearchOut,
    StageSummary,
)
from app.schemas.proposal import EmailSummary, ProposalSummary, ReviewSummary
from app.services import approval_service
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit

STALE_AFTER_DAYS = 3
# LeadDetail field -> agent task type
TASK_FIELDS = {
    "latest_research_task": "lead_research",
    "latest_score_task": "lead_score",
    "latest_call_prep_task": "call_prep",
    "latest_proposal_task": "proposal_draft",
    "latest_follow_up_task": "follow_up",
    "latest_objections_task": "objections",
    "latest_review_task": "deal_review",
}


def days_without_contact(lead: Lead) -> int:
    """Since the last call, email or meeting, or since the lead was added if there was none."""
    return (datetime.now(timezone.utc) - to_utc(lead.last_contact_at or lead.created_at)).days


def _staleness(lead: Lead) -> tuple[int | None, bool]:
    if lead.stage not in OPEN_STAGES:
        return None, False
    days = days_without_contact(lead)
    return days, days >= STALE_AFTER_DAYS


def _reminder_due(lead: Lead) -> bool:
    return (lead.stage in OPEN_STAGES and lead.next_follow_up_at is not None
            and to_utc(lead.next_follow_up_at) <= datetime.now(timezone.utc))


def to_out(lead: Lead) -> LeadOut:
    out = LeadOut.model_validate(lead)
    out.days_since_contact, out.is_stale = _staleness(lead)
    out.follow_up_due = _reminder_due(lead)
    return out


def _latest_task(db: Session, lead: Lead, task_type: str, status: AgentTaskStatus | None = None) -> AgentTask | None:
    q = select(AgentTask).where(AgentTask.lead_id == lead.id, AgentTask.task_type == task_type)
    if status:
        q = q.where(AgentTask.status == status)
    return db.scalar(q.order_by(AgentTask.id.desc()).limit(1))


def _fit(db: Session, lead: Lead) -> FitAssessment | None:
    """Whichever is newer: the latest research brief or the latest re-score."""
    found = []
    brief = lead.research[0] if lead.research else None
    if brief and brief.fit_score is not None:
        found.append(FitAssessment(score=brief.fit_score, reasons=brief.fit_reasons or [], unknowns=brief.unknowns or [],
                                   model_used=brief.model_used, assessed_at=brief.created_at, from_task="research"))
    task = _latest_task(db, lead, "lead_score", AgentTaskStatus.succeeded)
    if task and task.output:
        found.append(FitAssessment(score=task.output["fit_score"], reasons=task.output["fit_reasons"],
                                   unknowns=task.output.get("unknowns") or [], model_used=task.model_used,
                                   assessed_at=task.finished_at, from_task="score"))
    return max(found, key=lambda f: f.assessed_at) if found else None


def _call_prep(db: Session, lead: Lead) -> CallPrepOut | None:
    task = _latest_task(db, lead, "call_prep", AgentTaskStatus.succeeded)
    if not task or not task.output:
        return None
    return CallPrepOut(**task.output, model_used=task.model_used, created_at=task.finished_at)


def _negotiation(db: Session, lead: Lead) -> NegotiationOut | None:
    task = _latest_task(db, lead, "objections", AgentTaskStatus.succeeded)
    if not task or not task.output:
        return None
    return NegotiationOut(**task.output, model_used=task.model_used, created_at=task.finished_at)


def to_detail(db: Session, lead: Lead) -> LeadDetail:
    base = to_out(lead).model_dump()
    runs = {}
    for field, task_type in TASK_FIELDS.items():
        task = _latest_task(db, lead, task_type)
        runs[field] = AgentTaskOut.model_validate(task) if task else None
    # Queried afresh: a draft made in the background isn't in an already loaded relationship.
    drafts = db.scalars(select(Proposal).where(Proposal.lead_id == lead.id).order_by(Proposal.version.desc()))
    emails = db.scalars(select(EmailDraft).where(EmailDraft.lead_id == lead.id).order_by(EmailDraft.id.desc()))
    reviews = db.scalars(select(DealReview).where(DealReview.lead_id == lead.id).order_by(DealReview.id.desc()))
    return LeadDetail(
        **base,
        contacts=lead.contacts,
        interactions=lead.interactions,
        latest_research=ResearchOut.model_validate(lead.research[0]) if lead.research else None,
        fit=_fit(db, lead),
        latest_call_prep=_call_prep(db, lead),
        proposals=[ProposalSummary.model_validate(p) for p in drafts],
        emails=[EmailSummary.model_validate(e) for e in emails],
        reviews=[ReviewSummary.model_validate(r) for r in reviews],
        latest_negotiation=_negotiation(db, lead),
        **runs,
    )


def list_leads(db: Session, stage: LeadStage | None = None, search: str | None = None) -> list[Lead]:
    q = select(Lead).where(Lead.workspace_id == DEFAULT_WORKSPACE_ID)
    if stage:
        q = q.where(Lead.stage == stage)
    if search:
        like = f"%{search.lower()}%"
        q = q.where(func.lower(Lead.company_name).like(like) | func.lower(Lead.contact_name).like(like))
    return list(db.scalars(q.order_by(Lead.updated_at.desc())))


def get_lead(db: Session, lead_id: int) -> Lead | None:
    lead = db.get(Lead, lead_id)
    if lead is None or lead.workspace_id != DEFAULT_WORKSPACE_ID:
        return None
    return lead


def create_lead(db: Session, data: LeadCreate) -> Lead:
    lead = Lead(workspace_id=DEFAULT_WORKSPACE_ID, **data.model_dump(exclude={"contacts"}))
    lead.contacts = [LeadContact(**c.model_dump()) for c in data.contacts]
    db.add(lead)
    db.flush()
    audit(db, actor="founder", action="lead.created", entity_type="lead", entity_id=lead.id)
    db.commit()
    db.refresh(lead)
    return lead


def update_lead(db: Session, lead: Lead, data: LeadUpdate, actor: str = "founder") -> Lead:
    changes = data.model_dump(exclude_unset=True)
    old_stage = lead.stage
    for field, value in changes.items():
        setattr(lead, field, value)
    if old_stage == LeadStage.lost and lead.stage != LeadStage.lost:
        lead.lost_reason = None  # a reopened deal is no longer lost
    if old_stage != lead.stage:
        if lead.stage not in OPEN_STAGES:
            _closing_effects(db, lead)
        elif old_stage not in OPEN_STAGES:
            _reopening_effects(db, lead)
    details = {"fields": sorted(changes)}
    if "stage" in changes and changes["stage"] != old_stage:
        details["stage"] = {"from": old_stage.value, "to": lead.stage.value}
    audit(db, actor=actor, action="lead.updated", entity_type="lead", entity_id=lead.id, details=details)
    db.commit()
    db.refresh(lead)
    return lead


def _closing_effects(db: Session, lead: Lead) -> None:
    """The last sent proposal gets the client's answer, and nothing is left waiting on a closed deal."""
    answer_proposals(db, lead)
    lead.next_follow_up_at = None
    for item_type, model in (("proposal", Proposal), ("email", EmailDraft)):
        ids = list(db.scalars(select(model.id).where(model.lead_id == lead.id)))
        approval_service.withdraw(db, item_type, ids, "The deal was closed")


def answer_proposals(db: Session, lead: Lead) -> None:
    """The proposal sent last carries the client's answer once the deal is closed. Any other sent one,
    and all of them while the deal is open, are simply "sent". Doesn't commit."""
    sent = sorted(db.scalars(select(Proposal).where(Proposal.lead_id == lead.id, Proposal.sent_at.is_not(None))),
                  key=lambda p: (to_utc(p.sent_at), p.version))
    for proposal in sent:
        proposal.status = ProposalStatus.sent
    if sent and lead.stage not in OPEN_STAGES:
        sent[-1].status = ProposalStatus.accepted if lead.stage == LeadStage.won else ProposalStatus.rejected


def _reopening_effects(db: Session, lead: Lead) -> None:
    answer_proposals(db, lead)
    ids = list(db.scalars(select(DealReview.id).where(DealReview.lead_id == lead.id)))
    approval_service.withdraw(db, "review", ids, "The deal was reopened")


def close(db: Session, lead: Lead, outcome: LeadStage, reason: str | None) -> Lead:
    if lead.stage not in OPEN_STAGES:
        raise approval_service.Conflict(f"This deal is already {lead.stage.value}. Reopen it first.")
    reason = (reason or "").strip() or None
    lead.stage = outcome
    lead.lost_reason = reason if outcome == LeadStage.lost else None
    _closing_effects(db, lead)
    audit(db, actor="founder", action="lead.closed", entity_type="lead", entity_id=lead.id,
          details={"outcome": outcome.value, "reason": reason})
    db.commit()
    db.refresh(lead)
    return lead


def delete_lead(db: Session, lead: Lead) -> None:
    audit(db, actor="founder", action="lead.deleted", entity_type="lead", entity_id=lead.id,
          details={"company_name": lead.company_name})
    # Keep the run history, but unlink it: SQLite doesn't enforce SET NULL by default and can give
    # the next lead this id, which would then show this lead's research runs.
    db.execute(update(AgentTask).where(AgentTask.lead_id == lead.id).values(lead_id=None))
    db.execute(update(Knowledge).where(Knowledge.lead_id == lead.id).values(lead_id=None))
    # Draft ids get reused too, so their approvals have to go with them.
    for item_type, model in (("proposal", Proposal), ("email", EmailDraft), ("review", DealReview)):
        ids = list(db.scalars(select(model.id).where(model.lead_id == lead.id)))
        db.execute(sql_delete(Approval).where(Approval.item_type == item_type, Approval.item_id.in_(ids)))
    db.delete(lead)
    db.commit()


def add_interaction(db: Session, lead: Lead, data: InteractionIn, actor: str = "founder") -> Interaction:
    when = to_utc(data.occurred_at or datetime.now(timezone.utc))
    item = Interaction(lead_id=lead.id, type=data.type, summary=data.summary, occurred_at=when)
    db.add(item)
    if data.type != "note":
        if lead.last_contact_at is None or when > to_utc(lead.last_contact_at):
            lead.last_contact_at = when
        # Contact made on or after the reminder's time settles it. A future reminder stays.
        if lead.next_follow_up_at is not None and to_utc(lead.next_follow_up_at) <= when:
            lead.next_follow_up_at = None
    audit(db, actor=actor, action="interaction.logged", entity_type="lead", entity_id=lead.id,
          details={"type": data.type})
    db.commit()
    db.refresh(item)
    return item


def add_contact(db: Session, lead: Lead, data: ContactIn) -> LeadContact:
    contact = LeadContact(**data.model_dump())
    lead.contacts.append(contact)
    audit(db, actor="founder", action="contact.added", entity_type="lead", entity_id=lead.id)
    db.commit()
    db.refresh(contact)
    return contact


def delete_contact(db: Session, lead: Lead, contact: LeadContact) -> None:
    audit(db, actor="founder", action="contact.deleted", entity_type="lead", entity_id=lead.id,
          details={"contact_id": contact.id})
    lead.contacts.remove(contact)  # delete-orphan removes the row
    db.commit()


def _proposal_metrics(db: Session) -> ProposalMetrics:
    """Two of the plan's targets: sent within 24 hours of the discovery call, and approved without
    major edits (the text stayed at least 85% the agent's and the price wasn't changed)."""
    metrics = ProposalMetrics()
    proposals = db.scalars(
        select(Proposal).join(Lead).where(Lead.workspace_id == DEFAULT_WORKSPACE_ID))
    for p in proposals:
        if p.sent_at and not p.recorded:  # the targets measure work done in the app
            sent = to_utc(p.sent_at)
            calls = [to_utc(i.occurred_at) for i in p.lead.interactions
                     if i.type in ("call", "meeting") and to_utc(i.occurred_at) <= sent]
            if calls:  # without a logged call there is nothing to measure from
                metrics.sent_after_call += 1
                metrics.sent_within_24h += sent - max(calls) <= timedelta(hours=24)
        if p.approved_at:
            metrics.approved += 1
            same_price = p.amount_inr == p.draft_amount_inr
            alike = SequenceMatcher(None, p.draft_md, p.content_md, autojunk=False).ratio() >= 0.85
            metrics.approved_with_few_edits += same_price and alike
    return metrics


def pipeline_summary(db: Session) -> PipelineSummary:
    leads = list_leads(db)
    stages = []
    for stage in LeadStage:
        in_stage = [l for l in leads if l.stage == stage]
        stages.append(StageSummary(stage=stage, count=len(in_stage),
                                   value_inr=sum(l.deal_value_inr or 0 for l in in_stage)))
    open_leads = [l for l in leads if l.stage in OPEN_STAGES]
    won = sum(1 for l in leads if l.stage == LeadStage.won)
    lost = sum(1 for l in leads if l.stage == LeadStage.lost)
    pending = db.scalar(select(func.count()).select_from(Approval).where(
        Approval.workspace_id == DEFAULT_WORKSPACE_ID, Approval.status == ApprovalStatus.pending))
    lost_ids = [l.id for l in leads if l.stage == LeadStage.lost]
    reviewed = db.scalar(select(func.count(func.distinct(DealReview.lead_id))).where(
        DealReview.lead_id.in_(lost_ids), DealReview.status == ReviewStatus.approved))
    return PipelineSummary(
        lost_reviewed=reviewed or 0,
        pending_approvals=pending or 0,
        due_reminders=sum(1 for l in open_leads if _reminder_due(l)),
        proposal_metrics=_proposal_metrics(db),
        stages=stages,
        open_pipeline_value_inr=sum(l.deal_value_inr or 0 for l in open_leads),
        open_leads=len(open_leads),
        stale_leads=sum(1 for l in open_leads if _staleness(l)[1]),
        won_count=won,
        lost_count=lost,
        win_rate=round(won / (won + lost), 3) if (won + lost) else None,
    )
