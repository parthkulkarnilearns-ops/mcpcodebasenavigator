"""Common API schemas."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class RateLimitInfo(BaseModel):
    """GitHub API core rate-limit snapshot."""

    limit: int
    remaining: int
    used: int
    reset_at: datetime | None = None
    authenticated: bool = False


class HealthResponse(BaseModel):
    """Backend health check response."""

    status: str = "ok"
    app_name: str
    version: str
    environment: str
    phase: int = 1
    github_token_configured: bool = False
    mcp_server_name: str
    mcp_tools_available: int = 0
    rate_limit: RateLimitInfo | None = None


class ErrorDetail(BaseModel):
    """Structured error payload."""

    code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    """Envelope returned on API errors."""

    error: ErrorDetail
