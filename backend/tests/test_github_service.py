"""Unit tests for GitHubService with mocked PyGithub client."""

from unittest.mock import MagicMock

import pytest
from github import RateLimitExceededException, UnknownObjectException

from app.core.exceptions import GitHubRateLimitError, RepositoryNotFoundError, SecurityValidationError
from app.services.github_service import GitHubService, detect_language_from_path
from tests.conftest import make_fake_github_repo


def test_connect_and_cache_repository(github_service: GitHubService, fake_github_client: MagicMock) -> None:
    first = github_service.connect_repository("octocat", "hello-world")
    assert first.repository.full_name == "octocat/hello-world"
    assert first.languages[0].name == "Python"
    assert first.languages[0].percentage == 70.0
    assert first.cached is False

    second = github_service.connect_repository("octocat", "hello-world")
    assert second.cached is True
    # Metadata and languages were served from TTL cache on the second call
    assert fake_github_client.get_repo.call_count == 2


def test_get_repository_tree(github_service: GitHubService) -> None:
    tree = github_service.get_repository_tree("octocat", "hello-world", recursive=True)
    assert tree.ref == "main"
    assert tree.returned_entries == 3
    assert tree.entries[0].type == "dir"
    assert tree.entries[0].path == "src"


def test_read_text_file(github_service: GitHubService) -> None:
    result = github_service.read_file("octocat", "hello-world", path="README.md")
    assert result.is_binary is False
    assert result.language == "markdown"
    assert "MCP Codebase Navigator" in (result.content or "")
    assert result.line_count == 2


def test_rejects_private_repository(github_service: GitHubService, fake_github_client: MagicMock) -> None:
    fake_github_client.get_repo.return_value = make_fake_github_repo(private=True)
    with pytest.raises(RepositoryNotFoundError):
        github_service.get_repository_info("octocat", "secret-repo")


def test_translates_404_error(github_service: GitHubService, fake_github_client: MagicMock) -> None:
    fake_github_client.get_repo.side_effect = UnknownObjectException(404, {"message": "Not Found"}, {})
    with pytest.raises(RepositoryNotFoundError):
        github_service.get_repository_info("octocat", "missing")


def test_translates_rate_limit_error(github_service: GitHubService, fake_github_client: MagicMock) -> None:
    fake_github_client.get_repo.side_effect = RateLimitExceededException(
        403,
        {"message": "API rate limit exceeded"},
        {"x-ratelimit-limit": "60", "x-ratelimit-remaining": "0"},
    )
    with pytest.raises(GitHubRateLimitError):
        github_service.get_repository_info("octocat", "busy")


def test_path_traversal_rejected(github_service: GitHubService) -> None:
    with pytest.raises(SecurityValidationError):
        github_service.read_file("octocat", "hello-world", path="../secret.txt")


def test_detect_language_from_path() -> None:
    assert detect_language_from_path("src/app/main.py") == "python"
    assert detect_language_from_path("web/Component.tsx") == "tsx"
    assert detect_language_from_path("Dockerfile") == "dockerfile"
    assert detect_language_from_path("README.md") == "markdown"
