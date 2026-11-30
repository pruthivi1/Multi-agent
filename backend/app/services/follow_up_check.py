"""The daily pipeline check: find leads that need a follow-up and draft one for approval.

There is no external scheduler. While the backend runs, a background thread looks every so often
whether a check is due (once a day). Automatic drafting is off until it is switched on in
Settings, because every draft uses your model for minutes.
"""

import logging
import threading
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agent.follow_up import run_follow_up
from app.agent.runs import DailyLimitReached, active_task, execute_task, queue_task
from app.core import database
from app.core.config import get_settings
from app.models import AuditLog, EmailDraft, EmailStatus, Lead
from app.schemas.common import to_utc
from app.services import approval_service, email_service, lead_service
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, audit, get_workspace

log = logging.getLogger(__name__)

TASK_TYPE = "follow_up"
# "Daily", with slack so a check at 9:00 one day doesn't slip to later and later.
CHECK_EVERY = timedelta(hours=20)
_lock = threading.Lock()  # the button and the timer must not queue the same lead twice


def _skip_reason(db: Session, lead: Lead, due: bool, now: datetime) -> str | None:
    """Why a lead that needs contact shouldn't get another draft yet."""
    if active_task(db, lead, TASK_TYPE):
        return "being drafted"
    emails = list(db.scalars(select(EmailDraft).where(EmailDraft.lead_id == lead.id)))
    if any(e.status == EmailStatus.approved or approval_service.pending(db, email_service.ITEM, e.id)
           for e in emails):
        return "draft waiting"
    # A recently rejected draft shouldn't come straight back. A reminder that fell due after it may.
    quiet_since = now - timedelta(days=lead_service.STALE_AFTER_DAYS)
    for e in emails:
        created = to_utc(e.created_at)
        if created > quiet_since and not (due and to_utc(lead.next_follow_up_at) > created):
            return "drafted recently"
    return None


def candidates(db: Session) -> tuple[list[Lead], int]:
    """(leads to draft for, most urgent first; number that need contact but are already handled)."""
    now = datetime.now(timezone.utc)
    ready, handled = [], 0
    for lead in lead_service.list_leads(db):
        out = lead_service.to_out(lead)
        due = out.follow_up_due
        snoozed = lead.next_follow_up_at is not None and not due
        if not (due or (out.is_stale and not snoozed)):
            continue
        if _skip_reason(db, lead, due, now):
            handled += 1
        else:
            ready.append((not due, -(out.days_since_contact or 0), lead.id, lead))
    return [item[-1] for item in sorted(ready, key=lambda r: r[:3])], handled


def queue_check(db: Session, automatic: bool) -> dict:
    """Queue follow-up runs for the most urgent leads. The caller executes them."""
    settings = get_settings()
    with _lock:
        ready, handled = candidates(db)
        task_ids, limit_reached = [], False
        for lead in ready[: settings.follow_up_max_per_check]:
            try:
                task = queue_task(db, lead, TASK_TYPE, settings.daily_agent_run_limit, {"automatic": automatic})
            except DailyLimitReached:
                limit_reached = True
                break
            task_ids.append(task.id)
        result = {"queued": len(task_ids), "remaining": len(ready) - len(task_ids), "already_handled": handled,
                  "limit_reached": limit_reached}
        audit(db, actor="founder" if not automatic else "cro_agent", action="pipeline.checked",
              entity_type="workspace", entity_id=DEFAULT_WORKSPACE_ID, details={**result, "automatic": automatic})
        db.commit()
    return {**result, "task_ids": task_ids}


def run_tasks(task_ids: list[int]) -> None:
    for task_id in task_ids:  # one at a time: a local model can only do one well
        execute_task(task_id, run_follow_up)


def is_due(db: Session) -> bool:
    if not (get_workspace(db).settings or {}).get("auto_follow_ups"):
        return False
    last = db.scalar(
        select(AuditLog.created_at)
        .where(AuditLog.workspace_id == DEFAULT_WORKSPACE_ID, AuditLog.action == "pipeline.checked",
               AuditLog.actor == "cro_agent")
        .order_by(AuditLog.id.desc()).limit(1))
    return last is None or datetime.now(timezone.utc) - to_utc(last) >= CHECK_EVERY


def run_if_due() -> int:
    """Returns how many drafts were started."""
    with database.SessionLocal() as db:
        if not is_due(db):
            return 0
        task_ids = queue_check(db, automatic=True)["task_ids"]
    run_tasks(task_ids)
    return len(task_ids)


def start_scheduler(first_wait: float = 60) -> threading.Event | None:
    """Start the background thread. Returns the event that stops it, or None if switched off."""
    minutes = get_settings().follow_up_check_minutes
    if minutes <= 0:
        return None
    stop = threading.Event()

    def loop():
        wait = first_wait  # let the app finish starting
        while not stop.wait(wait):
            wait = minutes * 60
            try:
                run_if_due()
            except Exception:  # noqa: BLE001 - a failed check must not end the timer
                log.exception("Follow-up check failed")

    # A daemon thread, so stopping the server never waits for a slow model. Unfinished runs are
    # marked failed at the next start.
    threading.Thread(target=loop, name="follow-up-check", daemon=True).start()
    return stop
