from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.agent.research import DailyLimitReached, execute_research_task, queue_research
from app.core.config import get_settings
from app.core.database import get_db
from app.models import AgentTask, Lead, LeadStage
from app.schemas.agent import AgentTaskOut
from app.schemas.lead import (
    InteractionIn,
    InteractionOut,
    LeadCreate,
    LeadDetail,
    LeadOut,
    LeadUpdate,
    PipelineSummary,
    ResearchOut,
)
from app.services import lead_service
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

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
    return lead_service.to_detail(lead_service.create_lead(db, data))


@router.get("/leads/{lead_id}", response_model=LeadDetail)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    return lead_service.to_detail(_lead_or_404(lead_id, db))


@router.patch("/leads/{lead_id}", response_model=LeadDetail)
def update_lead(lead_id: int, data: LeadUpdate, db: Session = Depends(get_db)):
    lead = _lead_or_404(lead_id, db)
    return lead_service.to_detail(lead_service.update_lead(db, lead, data))


@router.delete("/leads/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lead(lead_id: int, db: Session = Depends(get_db)):
    lead_service.delete_lead(db, _lead_or_404(lead_id, db))
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/leads/{lead_id}/interactions", response_model=InteractionOut, status_code=status.HTTP_201_CREATED)
def log_interaction(lead_id: int, data: InteractionIn, db: Session = Depends(get_db)):
    return lead_service.add_interaction(db, _lead_or_404(lead_id, db), data)


@router.get("/pipeline/summary", response_model=PipelineSummary)
def pipeline_summary(db: Session = Depends(get_db)):
    return lead_service.pipeline_summary(db)


# ---------- CRO agent actions ----------


@router.post("/leads/{lead_id}/research", response_model=AgentTaskOut, status_code=status.HTTP_202_ACCEPTED)
def research_lead(lead_id: int, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Start research + fit scoring. Returns an agent task; poll /agent-tasks/{id} for the result."""
    lead = _lead_or_404(lead_id, db)
    try:
        task = queue_research(db, lead, get_settings().daily_agent_run_limit)
    except DailyLimitReached as e:
        raise HTTPException(status_code=429, detail=str(e)) from e
    background.add_task(execute_research_task, task.id)
    return task


@router.get("/leads/{lead_id}/research", response_model=list[ResearchOut])
def research_history(lead_id: int, db: Session = Depends(get_db)):
    return _lead_or_404(lead_id, db).research


@router.get("/agent-tasks/{task_id}", response_model=AgentTaskOut)
def get_agent_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(AgentTask, task_id)
    if task is None or task.workspace_id != DEFAULT_WORKSPACE_ID:
        raise HTTPException(status_code=404, detail="Agent task not found")
    return task
