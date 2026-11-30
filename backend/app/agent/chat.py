"""CRO agent chat: answer the founder, calling tools as needed, and stream what happens.

Chat uses the light model order (local first) because it reads notes and calls. Each reply is
logged as an agent task like every other run, and each conversation is saved.
"""

import logging
import threading
from collections.abc import Iterator
from datetime import date, datetime, timezone

from sqlalchemy.orm import Session

from app.agent.prompts import CHAT_SYSTEM
from app.agent.runs import AGENT, execute_task
from app.agent.tools import Toolbox
from app.core import database
from app.models import AgentTask, AgentTaskStatus
from app.services import chat_history, knowledge_service, lead_service
from app.services.model_provider import AllProvidersFailed, get_model_chain
from app.services.privacy import redact
from app.services.proposal_checks import rupees
from app.services.workspace_service import DEFAULT_WORKSPACE_ID, get_workspace

log = logging.getLogger(__name__)

MAX_STEPS = 8  # model turns per reply, so a confused model can't loop forever
MAX_HISTORY = 10
MAX_SNAPSHOT = 40


def pipeline_snapshot(db: Session) -> str:
    """Open leads, most urgent first, so a common question needs no tool call."""
    open_leads = [(lead, lead_service.to_out(lead)) for lead in lead_service.list_leads(db)]
    open_leads = [(l, o) for l, o in open_leads if o.days_since_contact is not None]
    open_leads.sort(key=lambda pair: (not pair[1].follow_up_due, not pair[1].is_stale,
                                      -(pair[1].deal_value_inr or 0)))
    rows = []
    for lead, out in open_leads[:MAX_SNAPSHOT]:
        contact = f"{out.days_since_contact}d ago" if out.last_contact_at else "never contacted"
        if out.follow_up_due:
            contact += ", reminder due"
        elif out.is_stale:
            contact += ", needs follow-up"
        waiting = [f"proposal v{p.version} {p.status.value}" for p in lead.proposals[:1]
                   if p.status.value in ("draft", "approved")]
        waiting += [f"email {e.status.value}" for e in lead.emails[:1] if e.status.value in ("draft", "approved")]
        value = rupees(out.deal_value_inr) if out.deal_value_inr is not None else "no value"
        rows.append(f"{lead.id} | {lead.company_name} | {lead.stage.value} | {value} | {contact} | "
                    f"{', '.join(waiting) or '-'}")
    if len(open_leads) > MAX_SNAPSHOT:
        rows.append(f"... and {len(open_leads) - MAX_SNAPSHOT} more (use list_leads)")
    return "\n".join(rows) or "No open leads."


def relevant_notes(db: Session, message: str) -> str:
    """The closest entries in the company brain to what the founder just asked."""
    found = knowledge_service.search(db, message, limit=3)
    if not found:
        return ""
    notes = "\n".join(
        f"- {row.title}: {' '.join(knowledge_service.without_contacts(db, row.content).split())[:500]}"
        for row, _, _ in found)
    return f"\n\nFrom the company brain, possibly relevant:\n{notes}"


def system_prompt(db: Session, message: str = "") -> str:
    ws = get_workspace(db)
    settings = ws.settings or {}
    prices = settings.get("price_ranges_inr") or {}
    low, high = prices.get("min"), prices.get("max")
    return CHAT_SYSTEM.format(
        company=ws.name, today=f"{date.today():%A %d %B %Y} ({date.today()})",
        services=", ".join(settings.get("services") or []) or "not set",
        price_min=low if low is not None else "?", price_max=high if high is not None else "?",
        icp=settings.get("ideal_client_profile") or "not set", pipeline=pipeline_snapshot(db),
    ) + relevant_notes(db, message)


def _start_runs(queued: list) -> None:
    def work():
        for task_id, handler in queued:
            execute_task(task_id, handler)

    if queued:
        threading.Thread(target=work, name="chat-runs", daemon=True).start()


STOPPED = "Stopped before the reply was finished"


def chat_events(message: str, conversation_id: int | None = None) -> Iterator[dict]:
    """Events for the browser: conversation, then thinking, text, tool, error and finally done."""
    db = database.SessionLocal()
    conversation = chat_history.get(db, conversation_id) if conversation_id else None
    if conversation is None:
        conversation = chat_history.start(db, message)
    # What was said before, from the database: the browser doesn't get to rewrite it.
    earlier = chat_history.messages(db, conversation.id)
    history = [{"role": m.role, "content": m.content} for m in earlier if m.content]
    founder_said = [m.content for m in earlier if m.role == "user"] + [message]
    chat_history.add(db, conversation, "user", message)  # saved even if the reply fails
    # The reply takes its place now, so one still being stopped stays ahead of the next question.
    reply_id = chat_history.add(db, conversation, "assistant", "", error=STOPPED).id
    task = AgentTask(workspace_id=DEFAULT_WORKSPACE_ID, agent=AGENT, task_type="chat",
                     status=AgentTaskStatus.running, input={"message": redact(message)[:500]})
    db.add(task)
    db.commit()
    task_id, conversation_id, title = task.id, conversation.id, conversation.title
    trace: dict = {"tools": [], "model_calls": []}
    toolbox = Toolbox(db, founder_said)
    said_text, done_tools = "", []
    outcome, model_used = (AgentTaskStatus.failed, STOPPED), None
    try:
        yield {"type": "conversation", "id": conversation_id, "title": title}
        messages = [{"role": "system", "content": system_prompt(db, message)}, *history[-MAX_HISTORY:],
                    {"role": "user", "content": message}]
        chain = get_model_chain(heavy=False)
        said = False
        for _ in range(MAX_STEPS):
            reply, thinking, first_text = None, False, True
            for kind, value in chain.stream_chat(messages, toolbox.schemas()):
                if kind == "thinking":
                    if not thinking:
                        thinking = True
                        yield {"type": "thinking"}
                elif kind == "text":
                    if said and first_text:  # separate it from what an earlier step said
                        said_text += "\n\n"
                        yield {"type": "text", "delta": "\n\n"}
                    said, first_text = True, False
                    said_text += value
                    yield {"type": "text", "delta": value}
                else:
                    reply = value
            if reply is None:
                raise AllProvidersFailed("The model sent no reply.")
            model_used = reply.model
            trace["model_calls"].append({"model": reply.model, **(reply.usage or {}),
                                         **({"skipped": reply.skipped} if reply.skipped else {})})
            if not reply.tool_calls:
                if not reply.text:
                    cut = " It ran out of room: load it with a longer context." if reply.finish_reason == "length" else ""
                    raise AllProvidersFailed("The model gave an empty reply." + cut)
                break
            messages.append({"role": "assistant", "content": reply.text, "tool_calls": [
                {"id": c.id, "type": "function", "function": {"name": c.name, "arguments": c.arguments or "{}"}}
                for c in reply.tool_calls]})
            for call in reply.tool_calls:
                result = toolbox.run(call.name, call.arguments)
                trace["tools"].append({"tool": call.name, "input": redact(call.arguments)[:300],
                                       "result": result.summary[:300] if result.ok else f"refused: {result.summary}"[:300]})
                done_tools.append({"name": call.name, "summary": result.summary, "ok": result.ok})
                yield {"type": "tool", **done_tools[-1]}
                messages.append({"role": "tool", "tool_call_id": call.id, "content": result.content})
        else:
            stopped = f"\n\nI stopped after {MAX_STEPS} steps. Ask me a narrower question."
            said_text += stopped
            yield {"type": "text", "delta": stopped}
        outcome = (AgentTaskStatus.succeeded, None)
    except AllProvidersFailed as e:
        outcome = (AgentTaskStatus.failed, str(e))
        yield {"type": "error", "message": str(e)}
    except Exception as e:  # noqa: BLE001 - tell the founder instead of cutting the stream
        log.exception("Chat reply %s crashed", task_id)
        outcome = (AgentTaskStatus.failed, f"Unexpected error: {e}")
        yield {"type": "error", "message": outcome[1]}
    finally:
        db.rollback()
        task = db.get(AgentTask, task_id)
        task.status, task.error = outcome
        task.model_used, task.trace = model_used, trace
        task.finished_at = datetime.now(timezone.utc)
        chat_history.finish(db, reply_id, said_text.strip(), done_tools, outcome[1])
        db.commit()
        db.close()
        _start_runs(toolbox.queued)  # after the reply, so chat and drafting don't fight for the model
    yield {"type": "done", "task_id": task_id}
