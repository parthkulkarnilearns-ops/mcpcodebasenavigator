"""Shared pytest fixtures with mocked GitHub objects."""

import base64
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.services.github_service import GitHubService, get_github_service


def make_fake_github_repo(
    owner: str = "octocat",
    name: str = "hello-world",
    *,
    private: bool = False,
) -> MagicMock:
    repo = MagicMock()
    repo.id = 1296269
    repo.name = name
    repo.full_name = f"{owner}/{name}"
    repo.owner = SimpleNamespace(
        login=owner,
        avatar_url="https://avatars.githubusercontent.com/u/583231?v=4",
        html_url=f"https://github.com/{owner}",
        type="User",
    )
    repo.description = "Sample public repository for unit testing."
    repo.html_url = f"https://github.com/{owner}/{name}"
    repo.homepage = "https://github.com"
    repo.default_branch = "main"
    repo.visibility = "private" if private else "public"
    repo.private = private
    repo.archived = False
    repo.fork = False
    repo.language = "Python"
    repo.license = SimpleNamespace(spdx_id="MIT", name="MIT License")
    repo.get_topics.return_value = ["mcp", "fastapi", "testing"]
    repo.stargazers_count = 420
    repo.forks_count = 64
    repo.watchers_count = 420
    repo.open_issues_count = 7
    repo.size = 1024
    now = datetime(2026, 1, 15, 12, 0, 0, tzinfo=timezone.utc)
    repo.created_at = now
    repo.updated_at = now
    repo.pushed_at = now
    repo.get_languages.return_value = {"Python": 7000, "TypeScript": 3000}

    tree_entries = [
        SimpleNamespace(path="src", type="tree", size=None, sha="sha-src"),
        SimpleNamespace(path="src/main.py", type="blob", size=120, sha="sha-main"),
        SimpleNamespace(path="README.md", type="blob", size=50, sha="sha-readme"),
    ]
    repo.get_git_tree.return_value = SimpleNamespace(tree=tree_entries, truncated=False)

    root_contents = [
        SimpleNamespace(
            path="src",
            name="src",
            type="dir",
            size=0,
            sha="sha-src",
            html_url=f"https://github.com/{owner}/{name}/tree/main/src",
        ),
        SimpleNamespace(
            path="README.md",
            name="README.md",
            type="file",
            size=50,
            sha="sha-readme",
            html_url=f"https://github.com/{owner}/{name}/blob/main/README.md",
        ),
    ]

    readme_bytes = b"# Hello World\nWelcome to MCP Codebase Navigator.\n"
    readme_file = MagicMock(spec=["path", "name", "sha", "size", "encoding", "content", "html_url"])
    from github.ContentFile import ContentFile

    readme_cf = MagicMock(spec=ContentFile)
    readme_cf.path = "README.md"
    readme_cf.name = "README.md"
    readme_cf.sha = "sha-readme"
    readme_cf.size = len(readme_bytes)
    readme_cf.encoding = "base64"
    readme_cf.content = base64.b64encode(readme_bytes).decode("ascii")
    readme_cf.html_url = f"https://github.com/{owner}/{name}/blob/main/README.md"

    def _get_contents(path: str, ref: str = "main") -> object:
        if path == "":
            return root_contents
        if path == "README.md":
            return readme_cf
        raise FileNotFoundError(path)

    repo.get_contents.side_effect = _get_contents
    return repo


@pytest.fixture
def test_settings() -> Settings:
    return Settings(
        app_env="test",
        debug=False,
        github_token=None,
        github_cache_ttl_seconds=60,
        max_file_size_bytes=524_288,
        max_tree_entries=500,
    )


@pytest.fixture
def fake_github_client() -> MagicMock:
    client = MagicMock()
    client.rate_limiting = (58, 60)
    client.rate_limiting_resettime = 1798055000
    client.get_repo.return_value = make_fake_github_repo()
    client.get_rate_limit.return_value = SimpleNamespace(
        resources=SimpleNamespace(
            core=SimpleNamespace(
                limit=60,
                remaining=58,
                reset=datetime(2026, 12, 24, 1, 0, 0, tzinfo=timezone.utc),
            )
        )
    )
    return client


@pytest.fixture
def github_service(test_settings: Settings, fake_github_client: MagicMock) -> GitHubService:
    return GitHubService(settings=test_settings, client=fake_github_client)


@pytest.fixture
def api_client(test_settings: Settings, github_service: GitHubService) -> TestClient:
    app = create_app(test_settings)
    app.dependency_overrides[get_github_service] = lambda: github_service
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()
