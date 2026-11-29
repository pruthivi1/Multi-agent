from app.agent import research
from app.services import model_provider
from app.services.model_provider import ModelChain, ModelResult, ProviderUnavailable


class FakeChain:
    def __init__(self, replies):
        self.replies = list(replies)
        self.calls = 0

    def complete_json(self, system, user):
        self.calls += 1
        assert "UNTRUSTED_EXTERNAL_DATA" in user
        return ModelResult(self.replies.pop(0), "fake:model")


GOOD = {
    "summary": "Acme builds billing tools.",
    "pain_points": [
        {"point": "Slow checkout", "source_url": "https://acme.test/"},
        {"point": "Invented claim", "source_url": "https://made-up.example/"},
    ],
    "tech_stack": ["React"],
    "news": [],
    "talking_points": ["Ask about checkout"],
    "fit_score": 82,
    "fit_reasons": ["Right size"],
}


def _start(client):
    lead = client.post("/api/v1/sales/leads", json={"company_name": "Acme", "website": "acme.test"}).json()
    return lead


def test_research_success_saves_brief_and_drops_fake_sources(client, monkeypatch):
    chain = FakeChain([{"summary": "missing fields"}, GOOD])  # first reply invalid -> one retry
    monkeypatch.setattr(research, "get_model_chain", lambda **kw: chain)
    monkeypatch.setattr(research.web_research, "read_website",
                        lambda url: {"url": "https://acme.test/", "title": "Acme", "text": "We build billing tools."})
    lead = _start(client)

    r = client.post(f"/api/v1/sales/leads/{lead['id']}/research")
    assert r.status_code == 202
    task = client.get(f"/api/v1/sales/agent-tasks/{r.json()['id']}").json()
    assert task["status"] == "succeeded", task
    assert task["model_used"] == "fake:model"
    assert chain.calls == 2

    detail = client.get(f"/api/v1/sales/leads/{lead['id']}").json()
    assert detail["fit_score"] == 82
    assert detail["stage"] == "new"  # research scores a lead but never moves it
    assert detail["latest_research_task"]["status"] == "succeeded"
    brief = detail["latest_research"]
    assert brief["pain_points"][0]["source_url"] == "https://acme.test/"
    assert brief["pain_points"][1]["source_url"] is None  # URL we never fetched is removed
    assert brief["sources"] == [{"title": "Acme", "url": "https://acme.test/"}]


def test_research_failure_is_recorded(client, monkeypatch):
    def boom():
        raise model_provider.AllProvidersFailed("No AI provider is configured.")

    class Broken:
        def complete_json(self, s, u):
            boom()

    monkeypatch.setattr(research, "get_model_chain", lambda **kw: Broken())
    monkeypatch.setattr(research.web_research, "read_website", lambda url: None)
    lead = _start(client)
    task_id = client.post(f"/api/v1/sales/leads/{lead['id']}/research").json()["id"]
    task = client.get(f"/api/v1/sales/agent-tasks/{task_id}").json()
    assert task["status"] == "failed"
    assert "No AI provider" in task["error"]
    assert client.get(f"/api/v1/sales/leads/{lead['id']}").json()["stage"] == "new"


def test_daily_limit(client, monkeypatch):
    monkeypatch.setattr(research, "get_model_chain", lambda **kw: FakeChain([GOOD]))
    monkeypatch.setattr(research.web_research, "read_website", lambda url: None)
    from app.core.config import get_settings
    monkeypatch.setattr(get_settings(), "daily_agent_run_limit", 1)
    lead = _start(client)
    assert client.post(f"/api/v1/sales/leads/{lead['id']}/research").status_code == 202
    assert client.post(f"/api/v1/sales/leads/{lead['id']}/research").status_code == 429


def test_chain_falls_back_to_next_provider():
    class Down:
        name = "down"
        def configured(self): return True
        def complete_json(self, s, u): raise ProviderUnavailable("429")

    class Skipped:
        name = "skipped"
        def configured(self): return False
        def complete_json(self, s, u): raise AssertionError("should be skipped")

    class Up:
        name = "up"
        def configured(self): return True
        def complete_json(self, s, u): return ModelResult({"ok": True}, "up:model")

    chain = ModelChain.__new__(ModelChain)
    chain.providers = [Down(), Skipped(), Up()]
    assert chain.complete_json("s", "u").model == "up:model"
    assert chain.available() == ["down", "up"]


def test_parse_json_handles_think_and_fences():
    raw = "<think>hmm</think>\nHere you go:\n```json\n{\"a\": 1}\n```"
    assert model_provider._parse_json(raw) == {"a": 1}
