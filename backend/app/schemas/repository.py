"""GitHub repository schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import RateLimitInfo


class RepoConnectRequest(BaseModel):
    """Request payload to connect a public GitHub repository."""

    repository: str = Field(
        ...,
        min_length=3,
        max_length=300,
        description="GitHub repository URL (https://github.com/owner/repo) or 'owner/repo'.",
        examples=["https://github.com/tiangolo/fastapi", "modelcontextprotocol/python-sdk"],
    )


class RepoOwner(BaseModel):
    """GitHub repository owner summary."""

    login: str
    avatar_url: str | None = None
    html_url: str | None = None
    type: str | None = None


class LanguageStat(BaseModel):
    """Programming language byte usage and percentage."""

    name: str
    bytes: int
    percentage: float


class RepoMetadata(BaseModel):
    """Core public GitHub repository metadata."""

    id: int
    name: str
    full_name: str
    owner: RepoOwner
    description: str | None = None
    html_url: str
    homepage: str | None = None
    default_branch: str
    visibility: str = "public"
    private: bool = False
    archived: bool = False
    fork: bool = False
    primary_language: str | None = None
    license_name: str | None = None
    topics: list[str] = Field(default_factory=list)
    stargazers_count: int = 0
    forks_count: int = 0
    watchers_count: int = 0
    open_issues_count: int = 0
    size_kb: int = 0
    created_at: datetime | None = None
    updated_at: datetime | None = None
    pushed_at: datetime | None = None


class RepoConnectResponse(BaseModel):
    """Response returned after connecting a public GitHub repository."""

    repository: RepoMetadata
    languages: list[LanguageStat] = Field(default_factory=list)
    rate_limit: RateLimitInfo | None = None
    cached: bool = False


class RepoLanguagesResponse(BaseModel):
    """Programming language breakdown for a repository."""

    full_name: str
    total_bytes: int
    languages: list[LanguageStat] = Field(default_factory=list)
    rate_limit: RateLimitInfo | None = None
    cached: bool = False


class TreeEntry(BaseModel):
    """A single file or folder entry from a repository tree or directory."""

    path: str
    name: str
    type: Literal["file", "dir", "submodule", "symlink"]
    size: int | None = None
    sha: str | None = None
    html_url: str | None = None


class RepoTreeResponse(BaseModel):
    """Recursive repository tree listing."""

    full_name: str
    ref: str
    total_entries: int
    returned_entries: int
    truncated: bool = False
    entries: list[TreeEntry] = Field(default_factory=list)
    rate_limit: RateLimitInfo | None = None
    cached: bool = False


class DirectoryContentsResponse(BaseModel):
    """Single-level directory contents listing."""

    full_name: str
    ref: str
    path: str
    entries: list[TreeEntry] = Field(default_factory=list)
    rate_limit: RateLimitInfo | None = None
    cached: bool = False


class FileContentResponse(BaseModel):
    """Read-only file payload treated strictly as untrusted data."""

    full_name: str
    ref: str
    path: str
    name: str
    sha: str | None = None
    size: int
    encoding: str = "utf-8"
    language: str | None = None
    is_binary: bool = False
    truncated: bool = False
    content: str | None = None
    line_count: int = 0
    html_url: str | None = None
    rate_limit: RateLimitInfo | None = None
    cached: bool = False
