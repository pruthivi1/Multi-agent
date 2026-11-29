import httpx

from app.core.config import Settings
from app.services import model_provider
from app.services.model_provider import LocalOpenAIProvider, ModelChain, OllamaProvider, ProviderUnavailable


def settings(**kw) -> Settings:
    base = dict(local_ai_model="", ollama_model="", groq_api_key="", groq_model="", gemini_api_key="", gemini_model="")
    base.update(kw)
    return Settings(_env_file=None, **base)


def test_heavy_and_light_orders():
    s = settings(local_ai_model="qwen3-8b", gemini_api_key="k", gemini_model="g-flash")
    assert ModelChain(s).available() == ["local", "gemini"]
    assert ModelChain(s, heavy=True).available() == ["gemini", "local"]


def test_unconfigured_providers_are_skipped():
    assert ModelChain(settings()).available() == []


def test_local_provider_parses_openai_reply(monkeypatch):
    captured = {}

    def fake_post(url, json, timeout, headers):
        captured.update(url=url, body=json, headers=headers)
        content = '<think>plan</think>{"ok": true}'
        return httpx.Response(200, json={"choices": [{"message": {"content": content}}]})

    monkeypatch.setattr(model_provider.httpx, "post", fake_post)
    p = LocalOpenAIProvider(settings(local_ai_model="qwen3-8b", local_ai_url="http://localhost:1234/v1/"))
    result = p.complete_json("sys", "user")
    assert result.data == {"ok": True}
    assert result.model == "local:qwen3-8b"
    assert captured["url"] == "http://localhost:1234/v1/chat/completions"
    assert captured["headers"] == {}
    assert "response_format" not in captured["body"]


def test_local_provider_down_raises_unavailable(monkeypatch):
    def refuse(*a, **k):
        raise httpx.ConnectError("refused")

    monkeypatch.setattr(model_provider.httpx, "post", refuse)
    p = LocalOpenAIProvider(settings(local_ai_model="m"))
    try:
        p.complete_json("s", "u")
    except ProviderUnavailable as e:
        assert "LM Studio" in str(e)
    else:
        raise AssertionError("expected ProviderUnavailable")


def test_ollama_sends_context_size(monkeypatch):
    captured = {}

    def fake_post(url, json, timeout):
        captured.update(json)
        return httpx.Response(200, json={"message": {"content": '{"a": 1}'}})

    monkeypatch.setattr(model_provider.httpx, "post", fake_post)
    OllamaProvider(settings(ollama_model="qwen3:8b", ollama_num_ctx=16384)).complete_json("s", "u")
    assert captured["options"]["num_ctx"] == 16384
