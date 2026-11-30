"""Recording proposals sent before they were in the app, and saved chat history."""

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.agent import chat
from app.agent.deal_review import timeline_facts
from app.core.database import SessionLocal
from app.models import AgentTask, Approval, AuditLog, ChatMessage, Lead
from app.services.model_provider import AllProvidersFailed
from tests.test_leads import make_lead
from tests.test_week5 import CHAT, Talk, ask, started  # noqa: F401 - "started" is a fixture
from tests.test_week6 import PROPOSALS, SUMMARY, close, detail, log, sent_proposal

LEADS = "/api/v1/sales/leads"
CHATS = "/api/v1/sales/agent/chats"


def ago(**span):
    return datetime.now(timezone.utc) - timedelta(**span)


def record(client, lead_id, sent=None, **extra):
    body = {"title": "Website proposal", "amount_inr": 120000, "sent_at": (sent or ago(days=10)).isoformat(),
            **extra}
    return client.post(f"{LEADS}/{lead_id}/proposals/past", json=body)


def recorded(client, lead_id, sent=None, **extra):
    r = record(client, lead_id, sent, **extra)
    assert r.status_code == 201, r.text
    return r.json()


def when(text):
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


# ---------- Past proposals ----------


def test_a_past_proposal_keeps_its_date_and_leaves_the_stage_alone(client):
    lead_id = make_lead(client)["id"]
    sent = ago(days=10)
    p = recorded(client, lead_id, sent, content="  Five pages.  ")
    assert (p["version"], p["status"], p["recorded"], p["amount_inr"]) == (1, "sent", True, 120000)
    assert when(p["sent_at"]) == sent

    lead = detail(client, lead_id)
    assert lead["stage"] == "new"
    assert when(lead["last_contact_at"]) == sent and lead["days_since_contact"] == 10
    assert [(i["type"], i["summary"], when(i["occurred_at"])) for i in lead["interactions"]] == [
        ("email", "Sent proposal version 1: Website proposal", sent)]
    full = client.get(f"{PROPOSALS}/{p['id']}").json()
    assert full["content_md"] == "Five pages." and full["pending_approval_id"] is None
    assert recorded(client, lead_id, ago(days=5))["version"] == 2
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(AuditLog)
                         .where(AuditLog.action == "proposal.recorded")) == 2


def test_an_email_already_logged_is_not_added_twice(client):
    lead_id = make_lead(client)["id"]
    recorded(client, lead_id, add_to_activity=False)
    lead = detail(client, lead_id)
    assert lead["interactions"] == [] and lead["last_contact_at"] is None


def test_an_older_record_does_not_move_last_contact_back(client):
    lead_id = make_lead(client)["id"]
    log(client, lead_id, "call", "Spoke", hours_ago=2)
    before = detail(client, lead_id)["last_contact_at"]
    recorded(client, lead_id)
    assert detail(client, lead_id)["last_contact_at"] == before


def test_bad_records_are_refused(client):
    lead_id = make_lead(client)["id"]
    assert record(client, lead_id, datetime.now(timezone.utc) + timedelta(days=1)).status_code == 422
    assert record(client, lead_id, title="   ").status_code == 422
    assert record(client, lead_id, amount_inr=-1).status_code == 422
    assert client.post(f"{LEADS}/{lead_id}/proposals/past", json={"title": "No date"}).status_code == 422
    assert record(client, 999).status_code == 404
    assert detail(client, lead_id)["proposals"] == []


def test_the_review_facts_see_when_it_really_went_out(client):
    lead_id = make_lead(client)["id"]
    log(client, lead_id, "call", "Discovery", hours_ago=240)
    recorded(client, lead_id, ago(hours=96))
    log(client, lead_id, "email", "Chased", hours_ago=24)
    with SessionLocal() as db:
        facts = timeline_facts(db.get(Lead, lead_id))
    assert "The first proposal went out 6 days after the first logged call or meeting." in facts
    assert "Proposals sent: 1. The last was version 1 at ₹1,20,000." in facts
    assert "Contacts logged after the last proposal: 1." in facts


def test_targets_only_count_proposals_sent_from_the_app(client):
    lead_id = make_lead(client)["id"]
    log(client, lead_id, "call", "Discovery", hours_ago=240)
    recorded(client, lead_id, ago(hours=230))
    metrics = client.get(SUMMARY).json()["proposal_metrics"]
    assert (metrics["sent_after_call"], metrics["sent_within_24h"], metrics["approved"]) == (0, 0, 0)


def test_on_a_closed_lead_the_latest_sent_one_carries_the_answer(client, monkeypatch):
    lead_id = make_lead(client)["id"]
    close(client, lead_id, "lost")
    later = recorded(client, lead_id, ago(days=3))
    assert later["status"] == "rejected"
    earlier = recorded(client, lead_id, ago(days=8))  # entered second, sent first
    assert earlier["status"] == "sent"
    statuses = {p["version"]: p["status"] for p in detail(client, lead_id)["proposals"]}
    assert statuses == {1: "rejected", 2: "sent"}

    client.patch(f"{LEADS}/{lead_id}", json={"stage": "negotiation"})
    assert {p["status"] for p in detail(client, lead_id)["proposals"]} == {"sent"}


def test_the_answer_follows_the_date_even_past_a_proposal_sent_from_the_app(client, monkeypatch):
    lead_id = make_lead(client)["id"]
    drafted = sent_proposal(client, monkeypatch, lead_id)
    old = recorded(client, lead_id, ago(days=20))
    close(client, lead_id, "won")
    assert client.get(f"{PROPOSALS}/{drafted}").json()["status"] == "accepted"
    assert client.get(f"{PROPOSALS}/{old['id']}").json()["status"] == "sent"


def test_a_record_without_text_cannot_become_a_template(client):
    lead_id = make_lead(client)["id"]
    empty = recorded(client, lead_id)
    r = client.post(f"{PROPOSALS}/{empty["id"]}/template")
    assert r.status_code == 409 and "no text" in r.json()["detail"]


def test_removing_a_record_takes_back_what_it_added(client):
    lead_id = make_lead(client)["id"]
    log(client, lead_id, "call", "Spoke", hours_ago=600)
    called = detail(client, lead_id)["last_contact_at"]
    close(client, lead_id, "lost")
    first = recorded(client, lead_id, ago(days=20))
    mistake = recorded(client, lead_id, ago(days=2))
    assert client.delete(f"{PROPOSALS}/{mistake['id']}").status_code == 204

    lead = detail(client, lead_id)
    assert [(p["id"], p["status"]) for p in lead["proposals"]] == [(first["id"], "rejected")]
    assert len([i for i in lead["interactions"] if i["type"] == "email"]) == 1
    assert client.delete(f"{PROPOSALS}/{first['id']}").status_code == 204
    lead = detail(client, lead_id)
    assert lead["proposals"] == [] and lead["last_contact_at"] == called
    assert client.delete(f"{PROPOSALS}/{first['id']}").status_code == 404


def test_only_records_can_be_removed(client, monkeypatch):
    lead_id = make_lead(client)["id"]
    pid = sent_proposal(client, monkeypatch, lead_id)
    assert client.delete(f"{PROPOSALS}/{pid}").status_code == 409
    assert client.get(f"{PROPOSALS}/{pid}").json()["recorded"] is False
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(Approval)) == 1


def test_deleting_the_lead_takes_its_records(client):
    lead_id = make_lead(client)["id"]
    p = recorded(client, lead_id)
    assert client.delete(f"{LEADS}/{lead_id}").status_code == 204
    assert client.get(f"{PROPOSALS}/{p['id']}").status_code == 404


# ---------- Saved chat history ----------


def saved(client, conversation_id):
    r = client.get(f"{CHATS}/{conversation_id}")
    assert r.status_code == 200, r.text
    return r.json()


def test_a_conversation_is_saved_with_what_the_agent_did(client, monkeypatch, started):  # noqa: F811
    lead_id = make_lead(client)["id"]
    question = "Tell me about   Acme and everything we know about them, please, in as much detail as you can"
    _, talk = ask(client, monkeypatch, [("get_lead", {"lead_id": lead_id})], "Here it is.", message=question)
    chat = saved(client, talk.conversation)
    assert chat["title"] == "Tell me about Acme and everything we know about them, please…"
    assert [(m["role"], m["content"], m["error"]) for m in chat["messages"]] == [
        ("user", question, None), ("assistant", "Here it is.", None)]
    assert chat["messages"][1]["tools"] == [{"name": "get_lead", "summary": "Opened Acme Corp", "ok": True}]


def test_the_model_gets_the_history_from_the_database(client, monkeypatch, started):  # noqa: F811
    _, first = ask(client, monkeypatch, "Acme first.", message="Who first?")
    _, second = ask(client, monkeypatch, "Because it is stale.", message="Why?", conversation=first.conversation)
    assert second.conversation == first.conversation
    assert [(m["role"], m["content"]) for m in second.seen[0][1:]] == [
        ("user", "Who first?"), ("assistant", "Acme first."), ("user", "Why?")]
    assert len(saved(client, first.conversation)["messages"]) == 4
    assert saved(client, first.conversation)["title"] == "Who first?"


def test_a_failed_reply_is_saved_with_its_error(client, monkeypatch):
    _, talk = ask(client, monkeypatch, AllProvidersFailed("No model is running."), message="Hello")
    messages = saved(client, talk.conversation)["messages"]
    assert [(m["role"], m["content"], m["error"]) for m in messages] == [
        ("user", "Hello", None), ("assistant", "", "No model is running.")]
    _, again = ask(client, monkeypatch, "Hi.", message="Still there?", conversation=talk.conversation)
    assert [m["role"] for m in again.seen[0]] == ["system", "user", "user"]  # nothing empty is sent back


def test_a_stopped_reply_is_saved_and_its_run_ends(client, monkeypatch, started):  # noqa: F811
    talk = Talk("Half an answer")
    monkeypatch.setattr(chat, "get_model_chain", lambda **kw: talk)
    reply = chat.chat_events("Hello")
    opened = next(reply)
    assert next(reply) == {"type": "text", "delta": "Half an answer"}
    waiting = saved(client, opened["id"])["messages"]
    assert [(m["role"], m["content"]) for m in waiting] == [("user", "Hello"), ("assistant", "")]
    reply.close()  # what the server does when the browser stops listening

    messages = saved(client, opened["id"])["messages"]
    assert (messages[1]["content"], messages[1]["error"]) == ("Half an answer", chat.STOPPED)
    with SessionLocal() as db:
        task = db.scalar(select(AgentTask))
        assert (task.status.value, task.error) == ("failed", chat.STOPPED) and task.finished_at


def test_a_chat_deleted_during_a_reply_stays_deleted(client, monkeypatch, started):  # noqa: F811
    monkeypatch.setattr(chat, "get_model_chain", lambda **kw: Talk("Too late"))
    reply = chat.chat_events("Hello")
    conversation_id = next(reply)["id"]
    assert client.delete(f"{CHATS}/{conversation_id}").status_code == 204
    assert [e["type"] for e in reply] == ["text", "done"]
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(ChatMessage)) == 0


def test_chats_are_listed_newest_first_and_can_be_deleted(client, monkeypatch):
    _, first = ask(client, monkeypatch, "1", message="First")
    _, second = ask(client, monkeypatch, "2", message="Second")
    assert [c["title"] for c in client.get(CHATS).json()] == ["Second", "First"]
    ask(client, monkeypatch, "3", message="More", conversation=first.conversation)
    assert [c["title"] for c in client.get(CHATS).json()] == ["First", "Second"]

    assert client.delete(f"{CHATS}/{second.conversation}").status_code == 204
    assert client.get(f"{CHATS}/{second.conversation}").status_code == 404
    assert client.delete(f"{CHATS}/{second.conversation}").status_code == 404
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(ChatMessage)) == 4
    _, third = ask(client, monkeypatch, "4", message="Third")
    assert third.conversation > second.conversation  # a deleted chat's id is not used again


def test_an_unknown_conversation_is_not_started(client, monkeypatch):
    talk = Talk("Never said.")
    monkeypatch.setattr("app.agent.chat.get_model_chain", lambda **kw: talk)
    r = client.post(CHAT, json={"message": "Hi", "conversation_id": 42})
    assert r.status_code == 404 and talk.seen == []
    assert client.get(CHATS).json() == []
