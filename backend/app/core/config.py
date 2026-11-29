from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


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

    ollama_url: str = "http://localhost:11434"
    ollama_model: str = ""
    ollama_num_ctx: int = 8192
    groq_api_key: str = ""
    groq_model: str = ""
    gemini_api_key: str = ""
    gemini_model: str = ""

    tavily_api_key: str = ""

    daily_agent_run_limit: int = 50

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    def provider_order(self, heavy: bool = False) -> list[str]:
        raw = self.ai_provider_order_heavy if heavy else self.ai_provider_order
        return [p.strip().lower() for p in raw.split(",") if p.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
