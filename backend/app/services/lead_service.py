from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Interaction, Lead, LeadContact, LeadStage
from app.models.sales import OPEN_STAGES
from app.schemas.lead import (
    InteractionIn,
    LeadCreate,
    LeadDetail,
    LeadOut,
    LeadUpdate,
    PipelineSummary,
    ResearchOut,
    StageSummary,
)
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit

STALE_AFTER_DAYS = 3


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    # SQLite returns naive datetimes; treat them as UTC.
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _staleness(lead: Lead) -> tuple[int | None, bool]:
    if lead.stage not in OPEN_STAGES:
        return None, False
    reference = _as_utc(lead.last_contact_at) or _as_utc(lead.created_at)
    days = (datetime.now(timezone.utc) - reference).days
    return days, days >= STALE_AFTER_DAYS


def to_out(lead: Lead) -> LeadOut:
    out = LeadOut.model_validate(lead)
    out.days_since_contact, out.is_stale = _staleness(lead)
    return out


def to_detail(lead: Lead) -> LeadDetail:
    base = to_out(lead).model_dump()
    return LeadDetail(
        **base,
        contacts=lead.contacts,
        interactions=lead.interactions,
        latest_research=ResearchOut.model_validate(lead.research[0]) if lead.research else None,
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


def update_lead(db: Session, lead: Lead, data: LeadUpdate) -> Lead:
    changes = data.model_dump(exclude_unset=True)
    old_stage = lead.stage
    for field, value in changes.items():
        setattr(lead, field, value)
    details = {"fields": sorted(changes)}
    if "stage" in changes and changes["stage"] != old_stage:
        details["stage"] = {"from": old_stage.value, "to": lead.stage.value}
    audit(db, actor="founder", action="lead.updated", entity_type="lead", entity_id=lead.id, details=details)
    db.commit()
    db.refresh(lead)
    return lead


def delete_lead(db: Session, lead: Lead) -> None:
    audit(db, actor="founder", action="lead.deleted", entity_type="lead", entity_id=lead.id,
          details={"company_name": lead.company_name})
    db.delete(lead)
    db.commit()


def add_interaction(db: Session, lead: Lead, data: InteractionIn) -> Interaction:
    when = data.occurred_at or datetime.now(timezone.utc)
    item = Interaction(lead_id=lead.id, type=data.type, summary=data.summary, occurred_at=when)
    db.add(item)
    if data.type != "note":
        current = _as_utc(lead.last_contact_at)
        if current is None or _as_utc(when) > current:
            lead.last_contact_at = when
    audit(db, actor="founder", action="interaction.logged", entity_type="lead", entity_id=lead.id,
          details={"type": data.type})
    db.commit()
    db.refresh(item)
    return item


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
    return PipelineSummary(
        stages=stages,
        open_pipeline_value_inr=sum(l.deal_value_inr or 0 for l in open_leads),
        open_leads=len(open_leads),
        stale_leads=sum(1 for l in open_leads if _staleness(l)[1]),
        won_count=won,
        lost_count=lost,
        win_rate=round(won / (won + lost), 3) if (won + lost) else None,
    )
