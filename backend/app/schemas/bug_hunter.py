"""Schemas for automated repository bug and security threat scanning."""

from typing import Literal

from pydantic import BaseModel, Field


class BugScanRequest(BaseModel):
    """Request payload to scan a public GitHub repository for bugs and threats."""

    owner: str = Field(..., min_length=1, max_length=100)
    repo: str = Field(..., min_length=1, max_length=100)
    ref: str | None = Field(default=None, max_length=255)
    max_files: int = Field(default=20, ge=1, le=50)
    use_ai: bool = True
    model: str | None = Field(default=None, max_length=120)


class BugFinding(BaseModel):
    """Single detected bug, risky pattern, or security threat."""

    id: str
    severity: Literal["critical", "warning", "suggestion"]
    category: Literal["security", "bug", "reliability", "hygiene"]
    source: Literal["static", "ai"] = "static"
    rule_id: str
    title: str
    description: str
    recommendation: str
    file_path: str
    line_number: int | None = None
    snippet: str = ""


class BugScanSummary(BaseModel):
    """Severity breakdown for a completed repository scan."""

    critical: int = 0
    warning: int = 0
    suggestion: int = 0
    total: int = 0


class BugScanResponse(BaseModel):
    """Complete automated bug and threat scan report."""

    repository: str
    ref: str
    files_scanned: int
    total_files_in_repo: int
    duration_ms: float
    ai_used: bool = False
    ai_model: str | None = None
    summary: BugScanSummary
    findings: list[BugFinding] = Field(default_factory=list)
