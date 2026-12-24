"""GitHub repository endpoints (Phase 1 read-only public repository support)."""

from fastapi import APIRouter, Depends, Query

from app.core.security import parse_github_repo_input
from app.schemas.common import RateLimitInfo
from app.schemas.repository import (
    DirectoryContentsResponse,
    FileContentResponse,
    RepoConnectRequest,
    RepoConnectResponse,
    RepoLanguagesResponse,
    RepoMetadata,
    RepoTreeResponse,
)
from app.services.github_service import GitHubService, get_github_service

router = APIRouter(prefix="/repos", tags=["Repositories"])


@router.get(
    "/rate-limit",
    response_model=RateLimitInfo | None,
    summary="Fetch live GitHub API rate-limit status",
)
def get_rate_limit(
    gh_service: GitHubService = Depends(get_github_service),
) -> RateLimitInfo | None:
    return gh_service.get_rate_limit_status()


@router.post(
    "/connect",
    response_model=RepoConnectResponse,
    summary="Connect a public GitHub repository",
)
def connect_repository(
    payload: RepoConnectRequest,
    gh_service: GitHubService = Depends(get_github_service),
) -> RepoConnectResponse:
    owner, repo = parse_github_repo_input(payload.repository)
    return gh_service.connect_repository(owner, repo)


@router.get(
    "/{owner}/{repo}",
    response_model=RepoMetadata,
    summary="Get repository metadata",
)
def get_repository_metadata(
    owner: str,
    repo: str,
    gh_service: GitHubService = Depends(get_github_service),
) -> RepoMetadata:
    metadata, _, _ = gh_service.get_repository_info(owner, repo)
    return metadata


@router.get(
    "/{owner}/{repo}/languages",
    response_model=RepoLanguagesResponse,
    summary="Get programming language breakdown",
)
def get_repository_languages(
    owner: str,
    repo: str,
    gh_service: GitHubService = Depends(get_github_service),
) -> RepoLanguagesResponse:
    return gh_service.get_languages(owner, repo)


@router.get(
    "/{owner}/{repo}/tree",
    response_model=RepoTreeResponse,
    summary="Get recursive repository file tree",
)
def get_repository_tree(
    owner: str,
    repo: str,
    ref: str | None = Query(default=None, description="Optional branch, tag, or commit SHA."),
    recursive: bool = Query(default=True, description="Fetch recursive tree when true."),
    gh_service: GitHubService = Depends(get_github_service),
) -> RepoTreeResponse:
    return gh_service.get_repository_tree(owner, repo, ref=ref, recursive=recursive)


@router.get(
    "/{owner}/{repo}/contents",
    response_model=DirectoryContentsResponse,
    summary="List contents of a repository directory",
)
def list_directory_contents(
    owner: str,
    repo: str,
    path: str = Query(default="", description="Relative directory path inside the repository."),
    ref: str | None = Query(default=None, description="Optional branch, tag, or commit SHA."),
    gh_service: GitHubService = Depends(get_github_service),
) -> DirectoryContentsResponse:
    return gh_service.list_directory_contents(owner, repo, path=path, ref=ref)


@router.get(
    "/{owner}/{repo}/file",
    response_model=FileContentResponse,
    summary="Read a single text file safely (read-only)",
)
def read_repository_file(
    owner: str,
    repo: str,
    path: str = Query(..., min_length=1, description="Relative file path inside the repository."),
    ref: str | None = Query(default=None, description="Optional branch, tag, or commit SHA."),
    gh_service: GitHubService = Depends(get_github_service),
) -> FileContentResponse:
    return gh_service.read_file(owner, repo, path=path, ref=ref)
