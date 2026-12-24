"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Centralized, validated backend settings.

    Credentials such as ``github_token`` live strictly on the backend and are
    never serialized to API responses or exposed to frontend code.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "MCP Codebase Navigator"
    app_env: Literal["development", "staging", "production", "test"] = "development"
    app_version: str = "0.1.0"
    debug: bool = True
    log_level: str = "INFO"

    host: str = "0.0.0.0"
    port: int = 8000
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # GitHub integration (backend-only secret)
    github_token: str | None = Field(default=None, repr=False)
    github_api_timeout: float = Field(default=15.0, ge=1.0, le=60.0)
    github_cache_ttl_seconds: int = Field(default=300, ge=0, le=3600)
    max_file_size_bytes: int = Field(default=524_288, ge=1024, le=2_097_152)
    max_tree_entries: int = Field(default=2000, ge=50, le=10_000)

    # MCP server
    mcp_server_name: str = "mcp-codebase-navigator"

    # Local Ollama agent
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "qwen3:4b"
    ollama_timeout: float = Field(default=120.0, ge=5.0, le=600.0)
    agent_max_steps: int = Field(default=8, ge=1, le=20)

    @field_validator("github_token", mode="before")
    @classmethod
    def normalize_empty_token(cls, value: object) -> str | None:
        if value is None:
            return None
        if isinstance(value, str):
            stripped = value.strip()
            return stripped if stripped else None
        return None

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]

    @property
    def has_github_token(self) -> bool:
        return bool(self.github_token)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
