from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.agent.call_prep import run_call_prep
from app.agent.deal_review import run_deal_review
from app.agent.follow_up import run_follow_up
from app.agent.objections import run_objections
from app.agent.proposal import run_proposal
from app.agent.research import run_research
from app.agent.runs import DailyLimitReached, Handler, active_task, execute_task, queue_task
from app.agent.scoring import run_score
from app.core.config import get_settings
from app.core.database import get_db
from app.models import AgentTask, Lead, LeadStage
from app.models.sales import OPEN_STAGES
from app.schemas.agent import AgentTaskOut, CloseRequest, FollowUpRequest
from app.schemas.lead import (
    ContactIn,
    CloseOut,
    ContactOut,
    InteractionIn,
    InteractionOut,
    LeadCreate,
    LeadDetail,
    LeadOut,
    LeadUpdate,
    PipelineSummary,
    ResearchOut,
)
from app.schemas.proposal import ActivityItem, PastProposalIn, ProposalSummary
from app.services import activity_service, approval_service, follow_up_check, lead_service, proposal_service
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, get_workspace

router = APIRouter(prefix="/sales", tags=["sales (CRO agent)"])


def _lead_or_404(lead_id: int, db: Session) -> Lead:
    lead = lead_service.get_lead(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


# ---------- Leads & pipeline ----------


@router.get("/leads", response_model=list[LeadOut])
def list_leads(stage: LeadStage | None = None, search: str | None = None, db: Session = Depends(get_db)):
    return [lead_service.to_out(l) for l in lead_service.list_leads(db, stage, search)]


@router.post("/leads", response_model=LeadDetail, status_code=status.HTTP_201_CREATED)
def create_lead(data: LeadCreate, db: Session = Depends(get_db)):
    return lead_service.to_detail(db, lead_service.create_lead(db, data))


@router.get("/leads/{lead_id}", response_model=LeadDetail)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    return lead_service.to_detail(db, _lead_or_404(lead_id, db))


@router.patch("/leads/{lead_id}", response_model=LeadDetail)
def update_lead(lead_id: int, data: LeadUpdate, db: Session = Depends(get_db)):
    lead = _lead_or_404(lead_id, db)
    return lead_service.to_detail(db, lead_service.update_lead(db, lead, data))


@router.delete("/leads/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    lead_service.delete_lead(db, _lead_or_404(lead_id, db))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/leads/{lead_id}/interactions", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def log_interaction(lead_id: int, data: InteractionIn, db: Session = Depends(get_db)):
    return lead_service.add_interaction(db, _lead_or_404(lead_id, db), data)


@router.post("/leads/{lead_id}/contacts", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def add_contact(lead_id: int, data: ContactIn, db: Session = Depends(get_db)):
    return lead_service.add_contact(db, _lead_or_404(lead_id, db), data)


@router.delete("/leads/{lead_id}/contacts/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(lead_id: int, contact_id: int, db: Session = Depends(get_db)):
    lead = _lead_or_404(lead_id, db)
    contact = next((c for c in lead.contacts if c.id == contact_id), None)
    if contact is None:
        raise HTTPException(status_code=404, detail="Contact not found")
    lead_service.delete_contact(db, lead, contact)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/pipeline/summary", response_model=PipelineSummary)
def pipeline_summary(db: Session = Depends(get_db)):
    return lead_service.pipeline_summary(db)


# ---------- CRO agent actions ----------


def _start_run(lead_id: int, task_type: str, handler: Handler, background: BackgroundTasks, db: Session,
               extra: dict | None = None) -> AgentTask:
    lead = _lead_or_404(lead_id, db)
    running = active_task(db, lead, task_type)
    if running:
        return running  # a double click must not start (and pay for) a second run
    try:
        task = queue_task(db, lead, task_type, get_settings().daily_agent_run_limit, extra)
    except DailyLimitReached as e:
        raise HTTPException(status_code=429, detail=str(e)) from e
    background.add_task(execute_task, task.id, handler)
    return task


@router.post("/leads/{lead_id}/research", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def research_lead(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Start research + fit scoring. Returns an agent task; poll /agent-tasks/{id} for the result."""
    return _start_run(lead_id, "lead_research", run_research, background, db)


@router.post("/leads/{lead_id}/score", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def score_lead(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Re-score the fit from notes, activity and the last brief. No web search."""
    return _start_run(lead_id, "lead_score", run_score, background, db)


@router.post("/leads/{lead_id}/call-prep", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def call_prep(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Questions to ask, risks to probe and likely competitors."""
    return _start_run(lead_id, "call_prep", run_call_prep, background, db)


@router.post("/leads/{lead_id}/proposal", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def draft_proposal(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Draft a new proposal version and put it in Approvals."""
    _lead_or_404(lead_id, db)
    if not (get_workspace(db).settings or {}).get("services"):
        raise HTTPException(status_code=409, detail="Add your services in Settings → Company & Sales first, "
                                                    "so the proposal only offers what you do.")
    return _start_run(lead_id, "proposal_draft", run_proposal, background, db)


@router.post("/leads/{lead_id}/follow-up", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def draft_follow_up(lead_id: int, background: BackgroundTasks, data: FollowUpRequest | None = None,
                    db: Session = Depends(get_db)):
    """Draft a follow-up email and put it in Approvals."""
    instruction = (data.instruction or "").strip() if data else ""
    return _start_run(lead_id, "follow_up", run_follow_up, background, db,
                      {"instruction": instruction} if instruction else None)


@router.post("/follow-ups/check", status_code=status.HTTP_202_ACCEPTED)
def check_follow_ups(background: BackgroundTasks, db: Session = Depends(get_db)):
    """Draft follow-ups for the leads that need contact most, now. Drafts are written one by one."""
    result = follow_up_check.queue_check(db, automatic=False)
    task_ids = result.pop("task_ids")
    background.add_task(follow_up_check.run_tasks, task_ids)
    return result


@router.post("/leads/{lead_id}/close", response_model=CloseOut)
def close_lead(lead_id: int, data: CloseRequest, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Mark a deal won or lost and start writing its review."""
    lead = _lead_or_404(lead_id, db)
    try:
        lead_service.close(db, lead, LeadStage(data.outcome), data.reason)
    except approval_service.Conflict as e:
        raise HTTPException(status_code=409, detail=str(e)) from e
    note = None
    try:
        task = queue_task(db, lead, "deal_review", get_settings().daily_agent_run_limit, {"reason": data.reason})
        background.add_task(execute_task, task.id, run_deal_review)
    except DailyLimitReached as e:  # the deal is closed either way
        note = f"No review was started. {e}"
    return CloseOut(lead=lead_service.to_detail(db, lead), review_note=note)


@router.post("/leads/{lead_id}/review", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def review_deal(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Draft the review of a closed deal again, for example after adding notes."""
    if _lead_or_404(lead_id, db).stage in OPEN_STAGES:
        raise HTTPException(status_code=409, detail="A review is written once the deal is won or lost.")
    return _start_run(lead_id, "deal_review", run_deal_review, background, db)


@router.post("/leads/{lead_id}/objections", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def objections(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Likely objections with answers, and a comparison with competitors."""
    return _start_run(lead_id, "objections", run_objections, background, db)


@router.post("/leads/{lead_id}/proposals/past", response_model=ProposalSummary, status_code=status.HTTP_201_CREATED)
def record_past_proposal(lead_id: int, data: PastProposalIn, db: Session = Depends(get_db)):
    """Record a proposal you sent before it was in the app, with the date you sent it."""
    return proposal_service.record_past(db, _lead_or_404(lead_id, db), data)


@router.get("/activity", response_model=list[ActivityItem])
def recent_activity(limit: int = Query(default=6, ge=1, le=30), db: Session = Depends(get_db)):
    return activity_service.recent(db, limit)


@router.get("/leads/{lead_id}/research", response_model=list[ResearchOut])
def research_history(lead_id: int, db: Session = Depends(get_db)):
    return _lead_or_404(lead_id, db).research


@router.get("/agent-tasks/{task_id}", response_model=AgentTaskOut)
def get_agent_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(AgentTask, task_id)
    if task is None or task.workspace_id != DEFAULT_WORKSPACE_ID:
        raise HTTPException(status_code=404, detail="Agent task not found")
    return task
