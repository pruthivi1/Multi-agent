"""AI provider chain: tries each free provider in order until one answers.

Providers:
- local:  any OpenAI-compatible server on your machine (LM Studio, Jan, llama.cpp) or OpenRouter
- ollama: Ollama's own API
- groq, gemini: free cloud tiers

Two orders: light tasks try local first; heavy tasks (research, proposals) try the
stronger free cloud models first and fall back to local. A provider with no settings
is skipped. A free-tier limit (HTTP 429) or a provider that is down moves on to the
next one, so you never get charged and rarely notice a limit.
"""

import json
import logging
import re
from collections.abc import Iterator
from dataclasses import dataclass

import httpx

from app.core.config import Settings, get_settings
from app.services.chat_stream import read_stream

log = logging.getLogger(__name__)

TIMEOUT = httpx.Timeout(180.0, connect=5.0)
# A large model on a laptop can need many minutes for one run, far more when it is on battery.
LOCAL_TIMEOUT = httpx.Timeout(1200.0, connect=5.0)


class ProviderUnavailable(Exception):
    """This provider can't answer right now; try the next one."""


class AllProvidersFailed(Exception):
    pass


class InvalidModelOutput(AllProvidersFailed):
    """No provider gave a usable answer, and at least one replied with something unreadable.
    Asking again may work, unlike when every provider is down."""


@dataclass
class ModelResult:
    data: dict
    model: str  # e.g. "ollama:qwen3:4b"
    usage: dict | None = None  # {"input_tokens", "output_tokens"}, if the provider reports them
    skipped: list[str] | None = None  # providers tried first that didn't answer


@dataclass
class ChatRequest:
    """Where to send a chat. All four providers accept the OpenAI chat format with tools."""

    label: str
    url: str
    headers: dict
    model: str
    timeout: httpx.Timeout
    extra: dict


def _usage(reported: dict | None, input_key: str, output_key: str) -> dict | None:
    reported = reported or {}
    found = {"input_tokens": reported.get(input_key), "output_tokens": reported.get(output_key)}
    return {k: v for k, v in found.items() if v is not None} or None


def _parse_json(text: str) -> dict:
    """Models sometimes wrap JSON in prose, code fences or <think> blocks; pull out the object."""
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    fenced = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, flags=re.DOTALL)
    if fenced:
        text = fenced.group(1)
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("No JSON object in model output")
    return json.loads(text[start : end + 1])


def stream_chat_reply(provider: str, request: ChatRequest, messages: list[dict],
                      tools: list[dict]) -> Iterator[tuple[str, object]]:
    """Send one chat turn and yield the events described in chat_stream.read_stream."""
    body = {"model": request.model, "messages": messages, "temperature": 0.3, "stream": True,
            "stream_options": {"include_usage": True}, **({"tools": tools} if tools else {})}
    # Not every server accepts the extra fields, so a refusal is retried without them.
    attempts = [{**body, **request.extra}, body] if request.extra else [body]
    try:
        for i, attempt in enumerate(attempts):
            with httpx.stream("POST", request.url, json=attempt, headers=request.headers,
                              timeout=request.timeout) as r:
                if r.status_code == 429:
                    raise ProviderUnavailable(f"{request.label} rate limit reached (429)")
                if r.status_code in (400, 422) and i + 1 < len(attempts):
                    continue
                if r.status_code != 200:
                    r.read()
                    raise ProviderUnavailable(f"{request.label} returned {r.status_code}: {r.text[:200]}")
                yield from read_stream(r.iter_lines(), f"{provider}:{request.model}")
                return
    except httpx.ReadTimeout as e:
        raise ProviderUnavailable(_too_slow(request.label)) from e
    except httpx.HTTPError as e:
        raise ProviderUnavailable(f"{request.label} not reachable at {request.url}: {e}") from e
    except (ValueError, KeyError, IndexError, AttributeError, TypeError) as e:
        raise ProviderUnavailable(f"{request.label} sent a reply that could not be read: {e}") from e


def _too_slow(who: str) -> str:
    return (f"{who} did not finish within {LOCAL_TIMEOUT.read / 60:.0f} minutes. "
            "Plug in your laptop, or try a smaller model that fits on your GPU.")


class OllamaProvider:
    name = "ollama"

    def __init__(self, s: Settings):
        self.url, self.model, self.num_ctx = s.ollama_url.rstrip("/"), s.ollama_model, s.ollama_num_ctx

    def configured(self) -> bool:
        return bool(self.url and self.model)

    def chat_request(self) -> ChatRequest:
        return ChatRequest("Ollama", f"{self.url}/v1/chat/completions", {}, self.model, LOCAL_TIMEOUT, {})

    def complete_json(self, system: str, user: str) -> ModelResult:
        body = {
            "model": self.model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "stream": False,
            "format": "json",
            "think": False,  # Qwen3: skip long "thinking" output; older Ollama versions ignore this
            # Ollama's default context is small and silently cuts long prompts. Set it explicitly.
            "options": {"temperature": 0.2, "num_ctx": self.num_ctx},
        }
        try:
            r = httpx.post(f"{self.url}/api/chat", json=body, timeout=LOCAL_TIMEOUT)
        except httpx.ReadTimeout as e:
            raise ProviderUnavailable(_too_slow("Ollama")) from e
        except httpx.HTTPError as e:
            raise ProviderUnavailable(f"Ollama not reachable at {self.url}: {e}") from e
        if r.status_code != 200:
            raise ProviderUnavailable(f"Ollama returned {r.status_code}: {r.text[:200]}")
        reply = r.json()
        return ModelResult(_parse_json(reply["message"]["content"]), f"ollama:{self.model}",
                           _usage(reply, "prompt_eval_count", "eval_count"))

    def ping(self) -> bool:
        try:
            return httpx.get(f"{self.url}/api/tags", timeout=3).status_code == 200
        except httpx.HTTPError:
            return False


class LocalOpenAIProvider:
    """Any OpenAI-compatible /chat/completions server: LM Studio, Jan, llama.cpp, OpenRouter."""

    name = "local"

    def __init__(self, s: Settings):
        self.url, self.model, self.key = s.local_ai_url.rstrip("/"), s.local_ai_model, s.local_ai_api_key
        self.chat_extra = s.local_chat_extra()

    def configured(self) -> bool:
        return bool(self.url and self.model)

    def _headers(self) -> dict:
        return {"Authorization": f"Bearer {self.key}"} if self.key else {}

    def chat_request(self) -> ChatRequest:
        return ChatRequest("The local model", f"{self.url}/chat/completions", self._headers(), self.model,
                           LOCAL_TIMEOUT, self.chat_extra)

    def complete_json(self, system: str, user: str) -> ModelResult:
        # No response_format: support for it differs between servers. The prompt asks for JSON
        # and _parse_json extracts it, which works on all of them.
        body = {
            "model": self.model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "temperature": 0.2,
            "stream": False,
        }
        try:
            r = httpx.post(f"{self.url}/chat/completions", json=body, timeout=LOCAL_TIMEOUT, headers=self._headers())
        except httpx.ReadTimeout as e:
            raise ProviderUnavailable(_too_slow("The local model")) from e
        except httpx.HTTPError as e:
            raise ProviderUnavailable(f"Local AI server not reachable at {self.url} (is LM Studio's server on?): {e}") from e
        if r.status_code == 429:
            raise ProviderUnavailable("Local AI server rate limit reached (429)")
        if r.status_code != 200:
            raise ProviderUnavailable(f"Local AI server returned {r.status_code}: {r.text[:200]}")
        reply = r.json()
        choice = reply["choices"][0]
        try:
            data = _parse_json(choice["message"]["content"] or "")
        except ValueError:
            if choice.get("finish_reason") != "length":
                raise
            # Asking again would be cut off in the same place.
            raise ProviderUnavailable(
                "The local model ran out of room before finishing. In LM Studio, reload it with a "
                "context length of 16384 or more."
            ) from None
        return ModelResult(data, f"local:{self.model}",
                           _usage(reply.get("usage"), "prompt_tokens", "completion_tokens"))

    def ping(self) -> bool:
        try:
            return httpx.get(f"{self.url}/models", timeout=3, headers=self._headers()).status_code == 200
        except httpx.HTTPError:
            return False


class GroqProvider:
    name = "groq"
    endpoint = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self, s: Settings):
        self.key, self.model = s.groq_api_key, s.groq_model

    def configured(self) -> bool:
        return bool(self.key and self.model)

    def chat_request(self) -> ChatRequest:
        return ChatRequest("Groq", self.endpoint, {"Authorization": f"Bearer {self.key}"}, self.model, TIMEOUT, {})

    def complete_json(self, system: str, user: str) -> ModelResult:
        body = {
            "model": self.model,
            "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
        }
        try:
            r = httpx.post(self.endpoint, json=body, timeout=TIMEOUT,
                           headers={"Authorization": f"Bearer {self.key}"})
        except httpx.HTTPError as e:
            raise ProviderUnavailable(f"Groq not reachable: {e}") from e
        if r.status_code == 429:
            raise ProviderUnavailable("Groq free-tier limit reached (429)")
        if r.status_code != 200:
            raise ProviderUnavailable(f"Groq returned {r.status_code}: {r.text[:200]}")
        reply = r.json()
        return ModelResult(_parse_json(reply["choices"][0]["message"]["content"]), f"groq:{self.model}",
                           _usage(reply.get("usage"), "prompt_tokens", "completion_tokens"))


class GeminiProvider:
    name = "gemini"

    def __init__(self, s: Settings):
        self.key, self.model = s.gemini_api_key, s.gemini_model

    def configured(self) -> bool:
        return bool(self.key and self.model)

    def chat_request(self) -> ChatRequest:
        return ChatRequest("Gemini", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
                           {"Authorization": f"Bearer {self.key}"}, self.model, TIMEOUT, {})

    def complete_json(self, system: str, user: str) -> ModelResult:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        body = {
            "systemInstruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
        }
        try:
            r = httpx.post(url, json=body, timeout=TIMEOUT, headers={"x-goog-api-key": self.key})
        except httpx.HTTPError as e:
            raise ProviderUnavailable(f"Gemini not reachable: {e}") from e
        if r.status_code == 429:
            raise ProviderUnavailable("Gemini free-tier limit reached (429)")
        if r.status_code != 200:
            raise ProviderUnavailable(f"Gemini returned {r.status_code}: {r.text[:200]}")
        reply = r.json()
        parts = reply["candidates"][0]["content"]["parts"]
        return ModelResult(_parse_json("".join(p.get("text", "") for p in parts)), f"gemini:{self.model}",
                           _usage(reply.get("usageMetadata"), "promptTokenCount", "candidatesTokenCount"))


PROVIDERS = {
    "local": LocalOpenAIProvider,
    "ollama": OllamaProvider,
    "groq": GroqProvider,
    "gemini": GeminiProvider,
}


class ModelChain:
    def __init__(self, settings: Settings | None = None, heavy: bool = False):
        s = settings or get_settings()
        self.providers = [PROVIDERS[n](s) for n in s.provider_order(heavy) if n in PROVIDERS]

    def available(self) -> list[str]:
        return [p.name for p in self.providers if p.configured()]

    def complete_json(self, system: str, user: str) -> ModelResult:
        errors, bad_output = [], False
        for p in self.providers:
            if not p.configured():
                continue
            try:
                result = p.complete_json(system, user)
                result.skipped = [e[:200] for e in errors] or None
                return result
            except (ProviderUnavailable, ValueError, KeyError, IndexError) as e:
                bad_output = bad_output or not isinstance(e, ProviderUnavailable)
                log.warning("Provider %s failed: %s", p.name, e)
                errors.append(f"{p.name}: {e}")
        if not errors:
            raise AllProvidersFailed(
                "No AI provider is configured. Set LOCAL_AI_MODEL (LM Studio) or OLLAMA_MODEL, "
                "or add a Groq/Gemini key in .env."
            )
        failure = InvalidModelOutput if bad_output else AllProvidersFailed
        raise failure("All AI providers failed. " + " | ".join(errors))


    def stream_chat(self, messages: list[dict], tools: list[dict]) -> Iterator[tuple[str, object]]:
        """One model turn, streamed. See stream_chat_reply for the events.

        Falls back to the next provider only while nothing has been shown to the founder.
        """
        errors = []
        for p in self.providers:
            if not p.configured():
                continue
            shown = False
            try:
                for kind, value in stream_chat_reply(p.name, p.chat_request(), messages, tools):
                    shown = shown or kind == "text"
                    if kind == "reply":
                        value.skipped = [e[:200] for e in errors] or None
                    yield kind, value
                return
            except ProviderUnavailable as e:
                if shown:
                    raise AllProvidersFailed(str(e)) from e
                log.warning("Provider %s failed: %s", p.name, e)
                errors.append(f"{p.name}: {e}")
        if not errors:
            raise AllProvidersFailed(
                "No AI provider is configured. Set LOCAL_AI_MODEL (LM Studio) or OLLAMA_MODEL, "
                "or add a Groq/Gemini key in .env."
            )
        raise AllProvidersFailed("All AI providers failed. " + " | ".join(errors))


def get_model_chain(heavy: bool = False) -> ModelChain:
    return ModelChain(heavy=heavy)
