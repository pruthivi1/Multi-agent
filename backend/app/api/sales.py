from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.agent.call_prep import run_call_prep
from app.agent.proposal import run_proposal
from app.agent.research import run_research
from app.agent.runs import DailyLimitReached, Handler, active_task, execute_task, queue_task
from app.agent.scoring import run_score
from app.core.config import get_settings
from app.core.database import get_db
from app.models import AgentTask, Lead, LeadStage
from app.schemas.agent import AgentTaskOut
from app.schemas.lead import (
    ContactIn,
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
from app.schemas.proposal import ActivityItem
from app.services import activity_service, lead_service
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


def _start_run(lead_id: int, task_type: str, handler: Handler, background: BackgroundTasks, db: Session) -> AgentTask:
    lead = _lead_or_404(lead_id, db)
    running = active_task(db, lead, task_type)
    if running:
        return running  # a double click must not start (and pay for) a second run
    try:
        task = queue_task(db, lead, task_type, get_settings().daily_agent_run_limit)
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
