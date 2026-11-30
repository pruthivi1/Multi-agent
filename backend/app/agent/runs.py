"""What every agent run shares: queueing, the daily limit, validation with one retry, and failure records.

Runs happen as background tasks: the API returns an agent task id at once and the UI polls
GET /api/v1/sales/agent-tasks/{id} until it finishes (a local model can take minutes).
"""

import logging
from collections.abc import Callable
from datetime import datetime, timedelta, timezone

from pydantic import BaseModel, ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core import database
from app.models import AgentTask, AgentTaskStatus, Lead
from app.services.model_provider import AllProvidersFailed, InvalidModelOutput, ModelChain
from app.services.workspace_service import DEFAULT_WORKSPACE_ID

log = logging.getLogger(__name__)

AGENT = "cro_agent"
ACTIVE_STATUSES = (AgentTaskStatus.queued, AgentTaskStatus.running)

# A handler does the work for one task and fills `trace` as it goes, so failed runs are logged too.
Handler = Callable[[Session, AgentTask, dict], None]


class DailyLimitReached(Exception):
    pass


def runs_today(db: Session, chat: bool = False) -> int:
    """Chat replies are counted apart: a conversation shouldn't use up research and drafting runs."""
    since = datetime.now(timezone.utc) - timedelta(days=1)
    return db.scalar(
        select(func.count()).select_from(AgentTask).where(
            AgentTask.workspace_id == DEFAULT_WORKSPACE_ID, AgentTask.created_at >= since,
            (AgentTask.task_type == "chat") if chat else (AgentTask.task_type != "chat"),
        )
    ) or 0


def active_task(db: Session, lead: Lead, task_type: str) -> AgentTask | None:
    return db.scalar(
        select(AgentTask)
        .where(AgentTask.lead_id == lead.id, AgentTask.task_type == task_type,
               AgentTask.status.in_(ACTIVE_STATUSES))
        .limit(1)
    )


def fail_interrupted_tasks(db: Session) -> int:
    """Tasks run inside the server process, so any still active at startup will never finish."""
    stuck = list(db.scalars(select(AgentTask).where(AgentTask.status.in_(ACTIVE_STATUSES))))
    for task in stuck:
        task.status = AgentTaskStatus.failed
        task.error = "Interrupted: the server restarted before this run finished. Start it again."
        task.finished_at = datetime.now(timezone.utc)
    db.commit()
    return len(stuck)


def queue_task(db: Session, lead: Lead, task_type: str, daily_limit: int, extra: dict | None = None) -> AgentTask:
    if runs_today(db) >= daily_limit:
        raise DailyLimitReached(f"Daily agent run limit ({daily_limit}) reached. Raise DAILY_AGENT_RUN_LIMIT in .env if needed.")
    task = AgentTask(workspace_id=DEFAULT_WORKSPACE_ID, agent=AGENT, task_type=task_type,
                     lead_id=lead.id, input={"lead_id": lead.id, **(extra or {})})
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def complete_validated[T: BaseModel](chain: ModelChain, system: str, user: str, schema: type[T],
                                     trace: dict) -> tuple[T, str]:
    """Ask for JSON matching `schema`, retrying once. Returns (result, model used)."""
    calls = trace.setdefault("model_calls", [])
    last_error = None
    for attempt in range(2):
        prompt = user if attempt == 0 else user + f"\n\nYour previous reply was invalid ({last_error}). Return only valid JSON in the exact format."
        try:
            result = chain.complete_json(system, prompt)
        except AllProvidersFailed as e:
            calls.append({"status": "failed", "error": str(e)[:500]})
            if attempt == 1 or not isinstance(e, InvalidModelOutput):
                raise
            last_error = "not a valid JSON object"
            continue
        call = {"model": result.model, **(result.usage or {})}
        if result.skipped:
            call["skipped"] = result.skipped
        calls.append(call)
        try:
            value = schema.model_validate(result.data)
        except ValidationError as e:
            first = e.errors()[0]
            last_error = f"{'.'.join(str(p) for p in first['loc'])}: {first['msg']}"
            call.update(status="invalid", error=last_error)
            continue
        call["status"] = "ok"
        return value, result.model
    raise ValueError(f"Model output failed validation twice: {last_error}")


def check_lead_still_there(db: Session, task: AgentTask) -> None:
    """Call after the slow part and before saving. Deleting a lead unlinks its tasks."""
    db.refresh(task)
    if task.lead_id is None:
        raise ValueError("The lead was deleted while this run was in progress")


def finish(task: AgentTask, model_used: str, output: dict) -> None:
    task.status, task.model_used, task.output = AgentTaskStatus.succeeded, model_used, output
    task.finished_at = datetime.now(timezone.utc)


def execute_task(task_id: int, handler: Handler) -> None:
    """Background entry point: own DB session, never raises."""
    db = database.SessionLocal()
    try:
        task = db.get(AgentTask, task_id)
        if task is None:
            return
        task.status = AgentTaskStatus.running
        db.commit()
        trace: dict = {"tools": [], "model_calls": []}
        error = None
        try:
            handler(db, task, trace)
            task.trace = trace
            db.commit()
        except (AllProvidersFailed, ValueError) as e:
            error = str(e)
        except Exception as e:  # noqa: BLE001 - record any unexpected failure instead of losing it
            log.exception("Agent task %s crashed", task_id)
            error = f"Unexpected error: {e}"
        if error is not None:
            db.rollback()
            task = db.get(AgentTask, task_id)
            task.status, task.error, task.trace = AgentTaskStatus.failed, error, trace
            task.finished_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()
