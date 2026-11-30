"""What the CRO agent may do from chat. The limits here are enforced in code, not asked of the model.

- Reading is free. Anything from the web is marked untrusted.
- Once a reply has read web content, nothing can be changed or started in that same reply, so text
  hidden in a page can't act through the agent.
- It can't close deals, delete anything or send anything. Drafts go to Approvals.
- Email addresses, phone numbers and contact names are removed before a result reaches the model.
"""

import datetime as dt
import json
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy.orm import Session

from app.agent.context import contact_names
from app.agent.follow_up import run_follow_up
from app.agent.prompts import untrusted
from app.agent.proposal import run_proposal
from app.agent.research import run_research
from app.agent.runs import DailyLimitReached, active_task, queue_task
from app.core.config import get_settings
from app.models import Lead, LeadStage
from app.schemas.lead import InteractionIn, LeadUpdate
from app.services import knowledge_service, lead_service, search_cache, web_research
from app.services.privacy import redact
from app.services.proposal_checks import rupees, words_of
from app.services.workspace_service import get_workspace

MAX_RESULT_CHARS = 5000
ACTOR = "cro_agent"


class ToolError(Exception):
    """Explains to the model why the tool did nothing."""


# --- Arguments ---


class NoLead(BaseModel):
    pass


class ListLeads(NoLead):
    stage: LeadStage | None = None
    search: str | None = Field(default=None, description="part of a company name")
    only_needing_follow_up: bool = False


class OneLead(BaseModel):
    lead_id: int = Field(description="the id from the lead list")


class SearchWeb(BaseModel):
    query: str = Field(min_length=3, max_length=200)


Lesson = Literal["win_loss", "objection", "case_study", "offer"]


class SearchKnowledge(BaseModel):
    query: str = Field(min_length=3, max_length=300, description="what you want to know")
    kind: Lesson | None = None


class SaveKnowledge(BaseModel):
    kind: Lesson
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=10, max_length=4000,
                         description="copied exactly from the founder's message, with nothing added")


class UpdateLead(OneLead):
    stage: Literal["new", "qualified", "discovery", "proposal_sent", "negotiation"] | None = None
    deal_value_inr: int | None = Field(default=None, ge=0)

    @field_validator("stage", mode="before")
    @classmethod
    def _closing_is_the_founders_call(cls, value):
        if value in ("won", "lost"):
            raise ValueError("Only the founder can close a deal: they choose Won or Lost on the lead page")
        return value


class LogInteraction(OneLead):
    type: Literal["call", "email", "meeting", "note"]
    summary: str = Field(min_length=1, max_length=2000, description="what happened, in the founder's words")


class SetReminder(OneLead):
    date: dt.date | None = Field(description="YYYY-MM-DD, or null to remove the reminder")


class DraftFollowUp(OneLead):
    instruction: str | None = Field(default=None, max_length=300, description="what the email should do")


@dataclass
class Result:
    content: str  # for the model
    summary: str  # for the founder
    ok: bool = True


@dataclass
class Tool:
    description: str
    arguments: type[BaseModel]
    run: Callable
    changes: bool = False  # changes data or starts a run


class Toolbox:
    def __init__(self, db: Session, founder_said: list[str] | None = None):
        self.db = db
        self.founder_said = founder_said or []  # their messages in this conversation
        self.read_web = False
        self.queued: list[tuple[int, Callable]] = []  # agent runs to start once the reply is done
        self.tools = {
            "list_leads": Tool("List leads with stage, value, days since contact and what is waiting.",
                               ListLeads, self.list_leads),
            "get_lead": Tool("One lead's notes, recent calls and emails, proposals and drafts.", OneLead,
                             self.get_lead),
            "get_research": Tool("The saved research brief for a lead.", OneLead, self.get_research),
            "read_website": Tool("Read the lead's own website now.", OneLead, self.read_website),
            "search_knowledge": Tool("Look up past win/loss notes, objections and answers, case studies and offers.",
                                     SearchKnowledge, self.search_knowledge),
            "save_knowledge": Tool("Save a lesson to the company brain when the founder asks you to.", SaveKnowledge,
                                   self.save_knowledge, changes=True),
            "update_lead": Tool("Move an open lead to another stage or set its deal value.", UpdateLead,
                                self.update_lead, changes=True),
            "log_interaction": Tool("Record a call, email, meeting or note that already happened.",
                                    LogInteraction, self.log_interaction, changes=True),
            "set_reminder": Tool("Set or remove the date to follow up with a lead.", SetReminder,
                                 self.set_reminder, changes=True),
            "draft_follow_up": Tool("Write a follow-up email draft for the founder to approve.", DraftFollowUp,
                                    self.draft_follow_up, changes=True),
            "draft_proposal": Tool("Write a proposal draft for the founder to approve.", OneLead,
                                   self.draft_proposal, changes=True),
            "start_research": Tool("Research a lead's company and score the fit.", OneLead, self.start_research,
                                   changes=True),
        }
        if get_settings().tavily_api_key:
            self.tools["search_web"] = Tool("Search the web for news about a company.", SearchWeb, self.search_web)

    def schemas(self) -> list[dict]:
        listed = []
        for name, tool in self.tools.items():
            schema = tool.arguments.model_json_schema()
            schema.pop("title", None)
            listed.append({"type": "function", "function": {
                "name": name, "description": tool.description, "parameters": schema}})
        return listed

    def run(self, name: str, arguments: str) -> Result:
        tool = self.tools.get(name)
        try:
            if tool is None:
                raise ToolError(f"There is no tool called {name}.")
            if tool.changes and self.read_web:
                raise ToolError("Refused: this reply has read content from the web, so nothing can be changed or "
                                "started in it. Tell the founder what you would do and let them ask again.")
            try:
                parsed = tool.arguments.model_validate(json.loads(arguments or "{}"))
            except ValidationError as e:
                first = e.errors()[0]
                reason = first["msg"].removeprefix("Value error, ")
                field = ".".join(str(part) for part in first["loc"])
                raise ToolError(reason if first["type"] == "value_error" else
                                f"Those arguments are not valid: {field}: {reason}") from e
            except ValueError as e:
                raise ToolError("Those arguments are not valid JSON.") from e
            result = tool.run(parsed)
        except (ToolError, DailyLimitReached) as e:
            self.db.rollback()
            return Result(f"Not done. {e}", str(e), ok=False)
        result.content = result.content[:MAX_RESULT_CHARS]
        return result

    # --- Helpers ---

    def _lead(self, lead_id: int) -> Lead:
        lead = lead_service.get_lead(self.db, lead_id)
        if lead is None:
            raise ToolError(f"There is no lead with id {lead_id}. Use list_leads to find it.")
        return lead

    def _clean(self, lead: Lead, text: str | None) -> str:
        return redact(text, contact_names(lead), keep=lead.company_name)

    # --- Reading ---

    def list_leads(self, args: ListLeads) -> Result:
        found = [lead_service.to_out(l) for l in lead_service.list_leads(self.db, args.stage, args.search)]
        if args.only_needing_follow_up:
            found = [l for l in found if l.is_stale or l.follow_up_due]
        rows = [{"id": l.id, "company": l.company_name, "stage": l.stage.value, "value_inr": l.deal_value_inr,
                 "fit": l.fit_score, "days_since_contact": l.days_since_contact,
                 "needs_follow_up": l.is_stale or l.follow_up_due,
                 "reminder": l.next_follow_up_at.date().isoformat() if l.next_follow_up_at else None}
                for l in found[:40]]
        return Result(json.dumps({"count": len(found), "leads": rows}),
                      f"Looked up {len(found)} lead{'s' if len(found) != 1 else ''}")

    def get_lead(self, args: OneLead) -> Result:
        lead = self._lead(args.lead_id)
        detail = lead_service.to_detail(self.db, lead)
        data = {
            "id": lead.id, "company": lead.company_name, "stage": lead.stage.value, "industry": lead.industry,
            "value_inr": lead.deal_value_inr, "fit_score": lead.fit_score, "website": lead.website,
            "days_since_contact": detail.days_since_contact, "notes": self._clean(lead, lead.notes),
            "recent_activity": [f"{i.occurred_at:%d %b %Y} {i.type}: {self._clean(lead, i.summary)[:300]}"
                                for i in lead.interactions[:6]],
            "proposals": [{"version": p.version, "status": p.status.value, "price_inr": p.amount_inr}
                          for p in detail.proposals],
            "email_drafts": [{"subject": self._clean(lead, e.subject), "status": e.status.value}
                             for e in detail.emails[:5]],
            "has_research": detail.latest_research is not None,
        }
        return Result(json.dumps(data), f"Opened {lead.company_name}")

    def get_research(self, args: OneLead) -> Result:
        lead = self._lead(args.lead_id)
        if not lead.research:
            raise ToolError(f"{lead.company_name} has no research yet. start_research makes it.")
        brief = lead.research[0]
        data = {"summary": brief.summary, "company_size": brief.company_size,
                "decision_makers": brief.decision_makers, "pain_points": brief.pain_points, "news": brief.news,
                "unknowns": brief.unknowns, "fit_score": brief.fit_score}
        self.read_web = True
        return Result(untrusted(self._clean(lead, json.dumps(data, ensure_ascii=False))),
                      f"Read the research on {lead.company_name}")

    def read_website(self, args: OneLead) -> Result:
        # Only the saved address: an address chosen by the model could carry data out.
        lead = self._lead(args.lead_id)
        if not lead.website:
            raise ToolError(f"No website is saved for {lead.company_name}.")
        page = web_research.read_website(lead.website)
        if not page:
            raise ToolError(f"The website of {lead.company_name} could not be read.")
        self.read_web = True
        return Result(untrusted(redact(f"{page['title']}\n{page['text']}")), f"Read {lead.company_name}'s website")

    def search_web(self, args: SearchWeb) -> Result:
        hits, outcome = search_cache.search(self.db, redact(args.query))
        self.read_web = True
        text = "\n\n".join(f"[{h['url']}]\n{h['title']}\n{h['content']}" for h in hits) or f"No results ({outcome})."
        return Result(untrusted(redact(text)), f"Searched the web: {args.query}")

    def search_knowledge(self, args: SearchKnowledge) -> Result:
        kinds = (args.kind,) if args.kind else knowledge_service.LESSONS
        found = knowledge_service.search(self.db, args.query, kinds)
        rows = [{"kind": row.kind, "title": row.title,
                 "note": knowledge_service.without_contacts(self.db, row.content)[:900]} for row, _, _ in found]
        how = f" by {found[0][2]}" if found else ""
        return Result(json.dumps({"found": len(rows), "entries": rows}, ensure_ascii=False),
                      f"Searched the company brain{how}: {len(rows)} found")

    # --- Changing ---

    def save_knowledge(self, args: SaveKnowledge) -> Result:
        # Saved notes shape later drafts, so a model's embellishment must not get in.
        quoted = words_of(args.content)
        if not any(quoted in words_of(said) for said in self.founder_said):
            raise ToolError("Only the founder's own words can be saved: copy them exactly from their message, "
                            "adding nothing. For a longer or reworded note they can use the Knowledge Base page.")
        knowledge_service.add(self.db, kind=args.kind, title=args.title, content=args.content, actor=ACTOR)
        self.db.commit()
        done = f'Saved "{args.title}" to the company brain'
        return Result(f"Done. {done}.", done)

    def update_lead(self, args: UpdateLead) -> Result:
        lead = self._lead(args.lead_id)
        if lead.stage in (LeadStage.won, LeadStage.lost):
            raise ToolError(f"{lead.company_name} is closed. Only the founder can reopen it.")
        changes = args.model_dump(exclude={"lead_id"}, exclude_none=True)
        if not changes:
            raise ToolError("Nothing to change: give a stage or a deal value.")
        lead_service.update_lead(self.db, lead, LeadUpdate(**changes), actor=ACTOR)
        parts = []
        if args.stage:
            parts.append(f"moved to {args.stage.replace('_', ' ')}")
        if args.deal_value_inr is not None:
            parts.append(f"value set to {rupees(args.deal_value_inr)}")
        done = f"{lead.company_name}: {' and '.join(parts)}"
        return Result(f"Done. {done}", done)

    def log_interaction(self, args: LogInteraction) -> Result:
        lead = self._lead(args.lead_id)
        lead_service.add_interaction(self.db, lead, InteractionIn(type=args.type, summary=args.summary),
                                     actor=ACTOR)
        done = f"Logged a {args.type} on {lead.company_name}"
        return Result(f"Done. {done}.", done)

    def set_reminder(self, args: SetReminder) -> Result:
        lead = self._lead(args.lead_id)
        when = None
        if args.date:
            if args.date < dt.date.today():
                raise ToolError(f"{args.date} is in the past. Today is {dt.date.today()}.")
            when = dt.datetime.combine(args.date, dt.time(9)).astimezone(dt.timezone.utc)  # 9:00 on this computer
        lead_service.update_lead(self.db, lead, LeadUpdate(next_follow_up_at=when), actor=ACTOR)
        done = (f"Reminder for {lead.company_name} on {args.date:%d %b %Y}" if args.date
                else f"Removed the reminder for {lead.company_name}")
        return Result(f"Done. {done}.", done)

    def _queue(self, lead: Lead, task_type: str, handler: Callable, what: str, extra: dict | None = None) -> Result:
        if active_task(self.db, lead, task_type):
            return Result(f"A {what} for {lead.company_name} is already being written.",
                          f"{what.capitalize()} for {lead.company_name} is already running")
        task = queue_task(self.db, lead, task_type, get_settings().daily_agent_run_limit, extra)
        self.queued.append((task.id, handler))
        where = "It will appear on the lead page" if what == "research brief" else "It will wait in Approvals"
        return Result(f"Started. {where} when ready, which can take a few minutes. It is not ready yet.",
                      f"Started a {what} for {lead.company_name}")

    def draft_follow_up(self, args: DraftFollowUp) -> Result:
        extra = {"instruction": args.instruction} if args.instruction else None
        return self._queue(self._lead(args.lead_id), "follow_up", run_follow_up, "follow-up draft", extra)

    def draft_proposal(self, args: OneLead) -> Result:
        lead = self._lead(args.lead_id)
        if not (get_workspace(self.db).settings or {}).get("services"):
            raise ToolError("The founder has to add their services in Settings first.")
        return self._queue(lead, "proposal_draft", run_proposal, "proposal draft")

    def start_research(self, args: OneLead) -> Result:
        return self._queue(self._lead(args.lead_id), "lead_research", run_research, "research brief")
