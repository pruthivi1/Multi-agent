"""Call prep, proposal drafts, approvals, sending, past proposals, PDF and recent activity."""

import pytest
from sqlalchemy import select

from app.agent import call_prep, proposal
from app.core.database import SessionLocal
from app.models import Approval, Knowledge, Proposal
from app.schemas.agent import ProposalDraft
from app.services.model_provider import ModelResult
from app.services.pdf import render_proposal
from app.services.proposal_checks import AMOUNT, TIMELINE, rupees, strip_amounts
from tests.test_leads import make_lead

LEADS = "/api/v1/sales/leads"
PROPOSALS = "/api/v1/sales/proposals"
APPROVALS = "/api/v1/approvals"
PAST = "/api/v1/knowledge/proposals"
SETTINGS = "/api/v1/workspace/settings"

DRAFT = {
    "title": "Client portal",
    "overview": "You need one place for clients to see their files.",
    "approach": "We build a web portal.",
    "deliverables": ["Login", "File sharing"],
    "out_of_scope": ["Mobile app"],
    "assumptions": ["You provide the branding"],
    "next_steps": ["Agree the scope"],
    "price_inr": 150000,
    "price_reason": "Matches the budget in your notes",
    "questions": ["Who signs off?"],
}


class Chain:
    def __init__(self, *replies):
        self.replies, self.prompts = list(replies), []

    def complete_json(self, system, user):
        self.prompts.append(system + "\n" + user)
        return ModelResult(self.replies.pop(0), "fake:model")


def draft(client, monkeypatch, lead=None, reply=None, **lead_fields):
    """Run a proposal draft and return (proposal, lead id, chain)."""
    chain = Chain(reply or DRAFT)
    monkeypatch.setattr(proposal, "get_model_chain", lambda **kw: chain)
    lead_id = lead or make_lead(client, **lead_fields)["id"]
    started = client.post(f"{LEADS}/{lead_id}/proposal")
    assert started.status_code == 202, started.text
    detail = client.get(f"{LEADS}/{lead_id}").json()
    task = detail["latest_proposal_task"]
    assert task["status"] == "succeeded", task
    return client.get(f"{PROPOSALS}/{task['output']['proposal_id']}").json(), lead_id, chain


def approve(client, p):
    return client.post(f"{APPROVALS}/{p['pending_approval_id']}/approve", json={"revision": p["revision"]})


def edit(client, p, **changes):
    return client.patch(f"{PROPOSALS}/{p['id']}", json={"revision": p["revision"], **changes})


# ---------- Drafting ----------


def test_a_draft_goes_to_approvals(client, monkeypatch):
    p, lead_id, _ = draft(client, monkeypatch)
    assert (p["version"], p["status"], p["amount_inr"], p["draft_amount_inr"]) == (1, "draft", 150000, 150000)
    assert p["content_md"] == p["draft_md"]
    assert p["content_md"].startswith("## What you need\n\n")
    assert "- Login\n- File sharing" in p["content_md"]
    assert "150" not in p["content_md"]  # the price lives only in its own field
    assert p["questions"][0].startswith("No call or meeting is logged")
    assert "Who signs off?" in p["questions"]
    assert p["blockers"] == []

    [waiting] = client.get(APPROVALS, params={"status": "pending"}).json()
    assert (waiting["proposal_id"], waiting["id"]) == (p["id"], p["pending_approval_id"])
    assert client.get("/api/v1/sales/pipeline/summary").json()["pending_approvals"] == 1
    detail = client.get(f"{LEADS}/{lead_id}").json()
    assert [x["version"] for x in detail["proposals"]] == [1]
    assert detail["stage"] == "new"  # drafting moves nothing


def test_a_logged_call_reaches_the_agent_without_personal_details(client, monkeypatch):
    lead = make_lead(client, contact_name="Asha Rao", notes="Asha Rao: asha@acme.test")
    client.post(f"{LEADS}/{lead['id']}/interactions",
                json={"type": "call", "summary": "Asha wants file sharing. Ring 9876543210."})
    p, _, chain = draft(client, monkeypatch, lead=lead["id"])
    sent = chain.prompts[0]
    assert "wants file sharing" in sent
    for secret in ("Asha", "asha@acme.test", "9876543210"):
        assert secret not in sent
    assert not any("No call" in q for q in p["questions"])


@pytest.mark.parametrize("price, expected", [
    (20000, "below your lowest price of ₹50,000"),
    (900000, "above your highest price of ₹5,00,000"),
])
def test_a_price_outside_the_range_is_refused(client, monkeypatch, price, expected):
    p, _, _ = draft(client, monkeypatch, reply={**DRAFT, "price_inr": price})
    assert p["amount_inr"] is None and p["draft_amount_inr"] is None and p["price_reason"] is None
    assert any(expected in q for q in p["questions"])
    assert p["blockers"] == ["Set the price."]
    assert approve(client, p).status_code == 409


def test_no_price_is_quoted_without_a_range(client, monkeypatch):
    client.put(SETTINGS, json={"price_ranges_inr": {"min": None, "max": None}})
    p, _, _ = draft(client, monkeypatch)
    assert p["amount_inr"] is None
    assert any("no price range is set" in q for q in p["questions"])


def test_money_in_the_text_is_removed_and_blocks_approval(client, monkeypatch):
    reply = {**DRAFT, "title": "Portal for ₹40,000",
             "overview": "Your budget is Rs. 20,000 (about 2 lakh) for 5 lakh students."}
    p, _, _ = draft(client, monkeypatch, reply=reply)
    assert p["title"] == "Portal for [price removed]"
    assert "Your budget is [price removed] (about [price removed]) for 5 lakh students." in p["content_md"]
    assert any("Amounts were removed" in q for q in p["questions"])
    assert p["blockers"] == ["Replace the placeholder text: [price removed]."]
    assert approve(client, p).status_code == 409


def test_services_must_be_set_first(client):
    client.put(SETTINGS, json={"services": []})
    lead = make_lead(client)
    r = client.post(f"{LEADS}/{lead['id']}/proposal")
    assert r.status_code == 409
    assert "services" in r.json()["detail"]
    assert client.get(f"{LEADS}/{lead['id']}").json()["latest_proposal_task"] is None


def test_a_new_version_replaces_the_waiting_one(client, monkeypatch):
    first, lead_id, _ = draft(client, monkeypatch)
    second, _, _ = draft(client, monkeypatch, lead=lead_id)
    assert second["version"] == 2
    waiting = client.get(APPROVALS, params={"status": "pending"}).json()
    assert [a["proposal_id"] for a in waiting] == [second["id"]]
    old = client.get(f"{PROPOSALS}/{first['id']}").json()
    assert (old["pending_approval_id"], old["newer_version_id"]) == (None, second["id"])
    withdrawn = client.get(APPROVALS, params={"status": "withdrawn"}).json()
    assert withdrawn[0]["note"] == "Replaced by version 2"


@pytest.mark.parametrize("value, expected", [
    (150000, 150000), (150000.4, 150000), ("1,50,000", 150000), ("₹150000", 150000), ("INR 1.5 lakh", 150000),
    ("90k", 90000), ("Rs. 75,000/-", 75000), (0, None), (-5, None), ("50,000 to 90,000", None),
    ("to be confirmed", None), (None, None), (True, None),
])
def test_prices_from_the_model_are_read_strictly(value, expected):
    assert ProposalDraft(**{**DRAFT, "price_inr": value}).price_inr == expected


def test_wrapped_strings_from_the_model_are_accepted():
    reply = {**DRAFT, "questions": [{"question": "Who signs off?"}], "deliverables": [{"item": "Login", "x": 1}],
             "assumptions": [{"a": "Brand", "b": "provided"}]}
    result = ProposalDraft(**reply)
    assert (result.questions, result.deliverables, result.assumptions) == (
        ["Who signs off?"], ["Login"], ["Brand – provided"])


@pytest.mark.parametrize("text", ["₹5,000", "Rs 200", "INR 1.5 lakh", "$40", "20000 rupees", "3 lakhs", "2 crore"])
def test_money_is_recognised(text):
    assert AMOUNT.search(text)


@pytest.mark.parametrize("text", ["2 lakh students", "12 stores", "version 2", "Firs 3 pages", "50% faster"])
def test_ordinary_numbers_are_not_money(text):
    assert strip_amounts(text) == (text, [])


def test_timing_is_recognised():
    for text in ("in 6 weeks", "a 2-3 month build", "two weeks", "by next week", "15 January", "March 2027", "in Q1",
                 "on 2027-01-15"):
        assert TIMELINE.search(text), text
    for text in ("weekly review", "we may add 2 screens", "24/7 support"):
        assert not TIMELINE.search(text), text


def test_a_comma_after_an_amount_stays_in_the_sentence():
    assert strip_amounts("Pay ₹2,00,000, then Rs 5, then go.") == (
        "Pay [price removed], then [price removed], then go.", ["₹2,00,000", "Rs 5"])


def test_rupee_grouping():
    assert [rupees(n) for n in (0, 999, 1000, 150000, 12345678)] == ["₹0", "₹999", "₹1,000", "₹1,50,000",
                                                                    "₹1,23,45,678"]


# ---------- Editing and approving ----------


def test_editing_keeps_the_agents_draft_and_checks_the_revision(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch)
    saved = edit(client, p, content_md="## Mine\n\nNew text", amount_inr=200000).json()
    assert (saved["revision"], saved["amount_inr"]) == (2, 200000)
    assert saved["draft_md"] == p["draft_md"] and saved["draft_amount_inr"] == 150000
    stale = edit(client, p, content_md="Other")
    assert stale.status_code == 409 and "somewhere else" in stale.json()["detail"]
    assert edit(client, saved, content_md="  ").status_code == 422
    assert edit(client, saved, title=None).status_code == 422
    assert edit(client, saved, amount_inr=200000).json()["revision"] == 2  # nothing changed


def test_approval_applies_only_to_the_text_that_was_seen(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch)
    edit(client, p, content_md="Changed after the founder looked")
    r = approve(client, p)
    assert r.status_code == 409 and "changed after you opened it" in r.json()["detail"]


def test_approve_then_edit_withdraws_the_approval(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch)
    assert approve(client, p).json()["status"] == "approved"
    assert approve(client, p).status_code == 409  # already decided
    approved = client.get(f"{PROPOSALS}/{p['id']}").json()
    assert approved["status"] == "approved" and approved["approved_at"] and approved["pending_approval_id"] is None

    changed = edit(client, approved, content_md="New promise").json()
    assert (changed["status"], changed["approved_at"]) == ("draft", None)
    assert changed["pending_approval_id"] not in (None, p["pending_approval_id"])
    assert client.post(f"{PROPOSALS}/{p['id']}/sent").status_code == 409


def test_a_rejected_draft_returns_when_edited(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch)
    r = client.post(f"{APPROVALS}/{p['pending_approval_id']}/reject",
                    json={"revision": p["revision"], "note": "Too vague"})
    assert r.json()["status"] == "rejected"
    rejected = client.get(f"{PROPOSALS}/{p['id']}").json()
    assert (rejected["status"], rejected["last_decision_note"], rejected["pending_approval_id"]) == (
        "draft", "Too vague", None)
    again = edit(client, rejected, content_md="Clearer").json()
    assert again["pending_approval_id"] and again["last_decision_note"] is None


def test_the_founder_may_price_outside_the_range_but_is_told(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch)
    changed = edit(client, p, amount_inr=10000).json()
    assert changed["blockers"] == []
    assert any("below your lowest price" in w for w in changed["warnings"])
    assert approve(client, changed).status_code == 200


def test_warnings_point_at_risky_text(client, monkeypatch):
    make_lead(client, company_name="Sample: Nimbus Logistics")
    p, _, _ = draft(client, monkeypatch)
    changed = edit(client, p, content_md="Ready in 6 weeks for ₹90,000, like we did for Nimbus Logistics.").json()
    text = " ".join(changed["warnings"])
    assert "6 weeks" in text and "₹90,000" in text and "Nimbus Logistics" in text
    assert "reads this" not in text
    rivals = edit(client, changed, content_md="Cheaper than a larger Agency or a freelancer.").json()
    assert any("(agency, freelancer). The client reads this." in w for w in rivals["warnings"])
    placeholder = edit(client, rivals, content_md="Dear [contact]").json()
    assert placeholder["blockers"] == ["Replace the placeholder text: [contact]."]


# ---------- Sending ----------


def test_only_an_approved_proposal_can_be_marked_sent(client, monkeypatch):
    p, lead_id, _ = draft(client, monkeypatch)
    assert client.post(f"{PROPOSALS}/{p['id']}/sent").status_code == 409
    approve(client, p)
    sent = client.post(f"{PROPOSALS}/{p['id']}/sent").json()
    assert sent["status"] == "sent" and sent["sent_at"].endswith("Z")
    lead = client.get(f"{LEADS}/{lead_id}").json()
    assert lead["stage"] == "proposal_sent"
    assert lead["last_contact_at"] and lead["interactions"][0]["type"] == "email"
    assert client.post(f"{PROPOSALS}/{p['id']}/sent").status_code == 409
    r = edit(client, sent, content_md="Rewrite history")
    assert r.status_code == 409 and "new version" in r.json()["detail"]


@pytest.mark.parametrize("stage", ["negotiation", "won"])
def test_sending_never_moves_a_lead_backwards(client, monkeypatch, stage):
    p, lead_id, _ = draft(client, monkeypatch)
    client.patch(f"{LEADS}/{lead_id}", json={"stage": stage})
    approve(client, p)
    client.post(f"{PROPOSALS}/{p['id']}/sent")
    assert client.get(f"{LEADS}/{lead_id}").json()["stage"] == stage


# ---------- Past proposals ----------


def test_saving_a_template_removes_what_identifies_the_client(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch, company_name="Sample: Acme Foods", contact_name="Asha Rao")
    assert client.post(f"{PROPOSALS}/{p['id']}/template").status_code == 409  # still a draft
    changed = edit(client, p, content_md="For Acme Foods and Asha Rao (asha@acme.test) at ₹90,000.").json()
    approve(client, changed)
    saved = client.post(f"{PROPOSALS}/{p['id']}/template").json()
    assert saved["content"] == "For the client and [contact] ([email]) at [price removed]."
    assert client.post(f"{PROPOSALS}/{p['id']}/template").json()["id"] == saved["id"]
    assert client.get(f"{PROPOSALS}/{p['id']}").json()["saved_as_template"] is True
    assert len(client.get(PAST).json()) == 1


def test_the_two_newest_past_proposals_are_used_without_prices(client, monkeypatch):
    for name in ("Oldest", "Middle", "Newest"):
        r = client.post(PAST, json={"title": name,
                                    "content": f"{name} layout. Price ₹75,000. Mail old@client.test today."})
        assert r.status_code == 201
    _, _, chain = draft(client, monkeypatch)
    sent = chain.prompts[0]
    assert "Newest layout" in sent and "Middle layout" in sent and "Oldest layout" not in sent
    assert "75,000" not in sent and "old@client.test" not in sent
    assert client.delete(f"{PAST}/{client.get(PAST).json()[0]['id']}").status_code == 204
    assert [t["title"] for t in client.get(PAST).json()] == ["Middle", "Oldest"]
    assert client.post(PAST, json={"title": "x", "content": "short"}).status_code == 422


def test_deleting_a_lead_takes_its_proposals_and_approvals(client, monkeypatch):
    p, lead_id, _ = draft(client, monkeypatch)
    approve(client, p)
    client.post(f"{PROPOSALS}/{p['id']}/template")
    assert client.delete(f"{LEADS}/{lead_id}").status_code == 204
    with SessionLocal() as db:
        assert db.scalars(select(Proposal)).all() == []
        assert db.scalars(select(Approval)).all() == []
        assert db.scalars(select(Knowledge)).one().lead_id is None  # the template itself is kept
    new = make_lead(client, company_name="New")
    assert new["id"] == lead_id and new["proposals"] == [] and new["latest_proposal_task"] is None
    assert client.get(APPROVALS).json() == []
    assert [a["text"] for a in client.get("/api/v1/sales/activity").json()] == ["Lead added: New"]


# ---------- PDF ----------


def test_pdf_is_marked_draft_until_approved(client, monkeypatch):
    p, _, _ = draft(client, monkeypatch, company_name="Sample: Acme/Foods")
    first = client.post(f"{PROPOSALS}/{p['id']}/pdf")
    assert first.status_code == 200 and first.headers["content-type"] == "application/pdf"
    assert first.content.startswith(b"%PDF")
    assert 'filename="Proposal-Sample-Acme-Foods-v1-DRAFT.pdf"' in first.headers["content-disposition"]
    approve(client, p)
    second = client.post(f"{PROPOSALS}/{p['id']}/pdf")
    assert "DRAFT" not in second.headers["content-disposition"]


def test_pdf_copes_with_awkward_text():
    content = ("# Heading\n\n## Another -- with dashes\n\nSnake__case and **bold** and an emoji 🚀 ₹.\n\n"
               "- " + "x" * 400 + "\n1. First\n2) Second\n\n**unclosed bold\n\n| a | b |\n\n" + "Long. " * 900)
    pdf = render_proposal(seller="Zed – Labs", client="Acme", contact=None, title="T " * 80, version=3,
                          content_md=content, amount_inr=None, draft=True)
    assert pdf.startswith(b"%PDF") and len(pdf) > 2000


# ---------- Call prep ----------

PREP = {
    "questions": [{"question": "Who decides?", "why": "Shapes the pitch"}, "What is the budget?"],
    "risks": ["They compare prices"],
    "competitors": [{"name": "BigAgency", "why": "Named on the call"}, {"name": "A freelancer"}],
}


def test_call_prep(client, monkeypatch):
    chain, orders = Chain(PREP), []
    monkeypatch.setattr(call_prep, "get_model_chain", lambda **kw: orders.append(kw) or chain)
    lead = make_lead(client, contact_name="Asha Rao")
    client.post(f"{LEADS}/{lead['id']}/interactions",
                json={"type": "call", "summary": "Asha is also talking to bigagency. asha@acme.test"})
    assert client.post(f"{LEADS}/{lead['id']}/call-prep").status_code == 202
    detail = client.get(f"{LEADS}/{lead['id']}").json()
    assert detail["latest_call_prep_task"]["status"] == "succeeded"
    prep = detail["latest_call_prep"]
    assert [q["question"] for q in prep["questions"]] == ["Who decides?", "What is the budget?"]
    assert [(c["name"], c["mentioned"]) for c in prep["competitors"]] == [("BigAgency", True),
                                                                          ("A freelancer", False)]
    assert orders == [{"heavy": False}]  # call notes go to the local model first
    assert "asha@acme.test" not in chain.prompts[0] and "Asha" not in chain.prompts[0]


def test_the_model_cannot_mark_its_own_guess_as_mentioned(client, monkeypatch):
    reply = {**PREP, "competitors": [{"name": "Invented Co", "mentioned": True}]}
    monkeypatch.setattr(call_prep, "get_model_chain", lambda **kw: Chain(reply))
    lead = make_lead(client)
    client.post(f"{LEADS}/{lead['id']}/call-prep")
    assert client.get(f"{LEADS}/{lead['id']}").json()["latest_call_prep"]["competitors"][0]["mentioned"] is False


def test_call_prep_without_questions_fails(client, monkeypatch):
    monkeypatch.setattr(call_prep, "get_model_chain", lambda **kw: Chain(*[{"questions": []}] * 2))
    lead = make_lead(client)
    client.post(f"{LEADS}/{lead['id']}/call-prep")
    detail = client.get(f"{LEADS}/{lead['id']}").json()
    assert detail["latest_call_prep_task"]["status"] == "failed" and detail["latest_call_prep"] is None


# ---------- Activity ----------


def test_recent_activity_reads_the_story(client, monkeypatch):
    p, lead_id, _ = draft(client, monkeypatch, company_name="Acme")
    items = client.get("/api/v1/sales/activity").json()
    assert items[0]["text"] == "Proposal drafted for Acme – needs review"
    assert items[0]["link"] == f"/sales/proposals/{p['id']}"
    approve(client, p)
    client.post(f"{PROPOSALS}/{p['id']}/sent")
    texts = [a["text"] for a in client.get("/api/v1/sales/activity", params={"limit": 2}).json()]
    assert texts == ["Proposal sent to Acme", "Proposal for Acme approved, ready to send"]
