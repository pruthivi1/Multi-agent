import json
import logging
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


log = logging.getLogger(__name__)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "sqlite:///./founderos.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Light tasks (summaries, follow-ups, chat): local first.
    ai_provider_order: str = "local,ollama,groq,gemini"
    # Heavy tasks (research, proposals): strongest free model first, local as fallback.
    ai_provider_order_heavy: str = "gemini,groq,local,ollama"

    # Any OpenAI-compatible server: LM Studio (:1234), Jan (:1337), llama.cpp (:8080), OpenRouter.
    local_ai_url: str = "http://localhost:1234/v1"
    local_ai_model: str = ""
    local_ai_api_key: str = ""
    # Embedding model on the same server, for searching knowledge by meaning. Empty: match words only.
    local_ai_embed_model: str = "text-embedding-nomic-embed-text-v1.5"
    # Extra fields (JSON) added to chat requests to the local server. The default switches off a reasoning
    # model's thinking, which otherwise takes minutes per reply. Set it empty to keep the thinking.
    local_ai_chat_extra: str = '{"reasoning_effort": "none"}'

    ollama_url: str = "http://localhost:11434"
    ollama_model: str = ""
    ollama_num_ctx: int = 8192
    groq_api_key: str = ""
    groq_model: str = ""
    gemini_api_key: str = ""
    gemini_model: str = ""

    tavily_api_key: str = ""

    daily_agent_run_limit: int = 50
    chat_daily_limit: int = 100

    # How often the running app looks whether the daily follow-up check is due. 0 turns it off.
    follow_up_check_minutes: int = 60
    follow_up_max_per_check: int = 3

    def local_chat_extra(self) -> dict:
        if not self.local_ai_chat_extra.strip():
            return {}
        try:
            extra = json.loads(self.local_ai_chat_extra)
        except ValueError:
            extra = None
        if not isinstance(extra, dict):
            log.warning("LOCAL_AI_CHAT_EXTRA is not a JSON object; ignoring it")
            return {}
        return extra

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    def provider_order(self, heavy: bool = False) -> list[str]:
        raw = self.ai_provider_order_heavy if heavy else self.ai_provider_order
        return [p.strip().lower() for p in raw.split(",") if p.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
