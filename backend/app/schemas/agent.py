"""Schemas for the local Ollama MCP Codebase Navigator agent."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class AgentMessage(BaseModel):
    """Single conversational turn between user and assistant."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=16_000)


class AgentChatRequest(BaseModel):
    """Request payload for asking the MCP agent about a connected repository."""

    owner: str = Field(..., min_length=1, max_length=100)
    repo: str = Field(..., min_length=1, max_length=100)
    message: str = Field(..., min_length=1, max_length=8000)
    history: list[AgentMessage] = Field(default_factory=list, max_length=20)
    model: str | None = Field(default=None, max_length=120)


class AgentToolTrace(BaseModel):
    """Execution trace for one MCP tool call made by the agent."""

    tool_name: str
    arguments: dict[str, Any] = Field(default_factory=dict)
    duration_ms: float
    is_error: bool = False
    summary: str = ""


class AgentChatResponse(BaseModel):
    """Structured response from the MCP Codebase Navigator agent."""

    answer: str
    model: str
    repository: str
    tool_calls: list[AgentToolTrace] = Field(default_factory=list)
    citations: list[str] = Field(default_factory=list)
    iterations: int
    duration_ms: float


class OllamaStatusResponse(BaseModel):
    """Health and installed-model status for the local Ollama runtime."""

    available: bool
    base_url: str
    default_model: str
    models: list[str] = Field(default_factory=list)
    error: str | None = None
