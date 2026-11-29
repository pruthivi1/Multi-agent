"""Behaviour the Sales screens depend on."""

from sqlalchemy import text

from app.agent import research, runs
from app.core.database import SessionLocal, init_db
from app.models import AgentTask, AgentTaskStatus
from app.services.model_provider import ModelChain, ModelResult, ProviderUnavailable
from tests.test_agent import GOOD
from tests.test_leads import make_lead

BASE = "/api/v1/sales/leads"


def test_explicit_nulls_are_rejected(client):
    url = f"{BASE}/{make_lead(client)['id']}"
    assert client.patch(url, json={"stage": None}).status_code == 422
    assert client.patch(url, json={"company_name": None}).status_code == 422
    # Optional fields can still be cleared.
    assert client.patch(url, json={"deal_value_inr": None}).json()["deal_value_inr"] is None


def test_pipeline_has_the_plan_stages(client):
    stages = [s["stage"] for s in client.get("/api/v1/sales/pipeline/summary").json()["stages"]]
    assert stages == ["new", "qualified", "discovery", "proposal_sent", "negotiation", "won", "lost"]


def test_old_stage_names_are_converted(client):
    first, second = make_lead(client), make_lead(client)
    with SessionLocal() as db:
        for lead, old in ((first, "researched"), (second, "contacted")):
            db.execute(text("UPDATE leads SET stage = :s WHERE id = :i"), {"s": old, "i": lead["id"]})
        db.commit()
    init_db()
    assert [l["stage"] for l in client.get(BASE).json()] == ["qualified", "qualified"]


def test_reopening_a_lost_lead_clears_the_reason(client):
    url = f"{BASE}/{make_lead(client)['id']}"
    assert client.patch(url, json={"stage": "lost", "lost_reason": "Price"}).json()["lost_reason"] == "Price"
    assert client.patch(url, json={"stage": "negotiation"}).json()["lost_reason"] is None


def test_times_are_stored_and_returned_as_utc(client):
    url = f"{BASE}/{make_lead(client)['id']}"
    client.post(url + "/interactions",
                json={"type": "call", "summary": "x", "occurred_at": "2026-11-20T21:00:00+05:30"})
    detail = client.get(url).json()
    assert detail["interactions"][0]["occurred_at"] == "2026-11-20T15:30:00Z"
    assert detail["last_contact_at"] == "2026-11-20T15:30:00Z"
    assert detail["created_at"].endswith("Z")


def test_contacts_can_be_added_and_removed(client):
    lead = make_lead(client)
    other = make_lead(client, company_name="Other")
    url = f"{BASE}/{lead['id']}/contacts"
    added = client.post(url, json={"name": "Ravi", "role": "CTO"})
    assert added.status_code == 201
    contact_id = added.json()["id"]
    assert len(client.get(f"{BASE}/{lead['id']}").json()["contacts"]) == 2
    # A contact can only be removed through its own lead.
    assert client.delete(f"{BASE}/{other['id']}/contacts/{contact_id}").status_code == 404
    assert client.delete(f"{url}/{contact_id}").status_code == 204
    assert [c["name"] for c in client.get(f"{BASE}/{lead['id']}").json()["contacts"]] == ["Asha"]


class ScriptedProvider:
    name = "scripted"

    def __init__(self, replies):
        self.replies, self.calls = list(replies), 0

    def configured(self):
        return True

    def complete_json(self, system, user):
        self.calls += 1
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return ModelResult(reply, "scripted:model")


def _research_with(client, monkeypatch, replies):
    provider = ScriptedProvider(replies)
    chain = ModelChain.__new__(ModelChain)
    chain.providers = [provider]
    monkeypatch.setattr(research, "get_model_chain", lambda **kw: chain)
    url = f"{BASE}/{make_lead(client)['id']}"
    client.post(url + "/research")
    return client.get(url).json()["latest_research_task"], provider.calls


def test_unreadable_reply_is_retried_once(client, monkeypatch):
    task, calls = _research_with(client, monkeypatch, [ValueError("No JSON object"), GOOD])
    assert (task["status"], calls) == ("succeeded", 2)


def test_unreadable_reply_fails_after_one_retry(client, monkeypatch):
    task, calls = _research_with(client, monkeypatch, [ValueError("No JSON object")] * 2)
    assert (task["status"], calls) == ("failed", 2)


def test_provider_that_is_down_is_not_retried(client, monkeypatch):
    task, calls = _research_with(client, monkeypatch, [ProviderUnavailable("server is off")])
    assert (task["status"], calls) == ("failed", 1)
    assert "server is off" in task["error"]


def _insert_running_task(lead_id):
    with SessionLocal() as db:
        task = AgentTask(workspace_id=1, agent="cro_agent", task_type="lead_research",
                         lead_id=lead_id, status=AgentTaskStatus.running)
        db.add(task)
        db.commit()
        return task.id


def test_second_click_returns_the_running_task(client):
    lead = make_lead(client)
    running_id = _insert_running_task(lead["id"])
    r = client.post(f"{BASE}/{lead['id']}/research")
    assert r.status_code == 202
    assert r.json()["id"] == running_id


def test_new_lead_does_not_inherit_a_deleted_leads_research_run(client):
    old = make_lead(client)
    _insert_running_task(old["id"])
    assert client.delete(f"{BASE}/{old['id']}").status_code == 204
    new = make_lead(client, company_name="New")
    assert new["id"] == old["id"]  # SQLite reuses the id, which is what made this possible
    assert new["latest_research_task"] is None


def test_restart_fails_interrupted_tasks(client):
    task_id = _insert_running_task(make_lead(client)["id"])
    with SessionLocal() as db:
        assert runs.fail_interrupted_tasks(db) == 1
    task = client.get(f"/api/v1/sales/agent-tasks/{task_id}").json()
    assert task["status"] == "failed"
    assert "restarted" in task["error"]
