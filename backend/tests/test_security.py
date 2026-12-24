"""Unit tests for repository input and path security validation."""

import pytest

from app.core.exceptions import SecurityValidationError, ValidationError
from app.core.security import (
    is_probably_binary,
    parse_github_repo_input,
    validate_git_ref,
    validate_repo_path,
)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("tiangolo/fastapi", ("tiangolo", "fastapi")),
        ("https://github.com/modelcontextprotocol/python-sdk", ("modelcontextprotocol", "python-sdk")),
        ("https://github.com/vitejs/vite.git", ("vitejs", "vite")),
        ("https://www.github.com/encode/httpx/", ("encode", "httpx")),
    ],
)
def test_parse_valid_repo_inputs(raw: str, expected: tuple[str, str]) -> None:
    assert parse_github_repo_input(raw) == expected


@pytest.mark.parametrize(
    "raw",
    [
        "",
        "not-a-repo",
        "http://github.com/owner/repo",
        "https://evil.example/owner/repo",
        "https://github.com/only-owner",
        "owner/repo/extra",
        "../owner/repo",
        "owner/..repo",
    ],
)
def test_parse_invalid_repo_inputs(raw: str) -> None:
    with pytest.raises((ValidationError, SecurityValidationError)):
        parse_github_repo_input(raw)


@pytest.mark.parametrize(
    "bad_path",
    [
        "../etc/passwd",
        "src/../../secret",
        "/etc/passwd",
        "C:/Windows/System32",
        "src\\main.py",
        "src/file\x00.py",
    ],
)
def test_validate_repo_path_blocks_traversal(bad_path: str) -> None:
    with pytest.raises(SecurityValidationError):
        validate_repo_path(bad_path)


def test_validate_repo_path_accepts_safe_paths() -> None:
    assert validate_repo_path("") == ""
    assert validate_repo_path("src/app/main.py", allow_empty=False) == "src/app/main.py"
    assert validate_repo_path("README.md", allow_empty=False) == "README.md"


def test_validate_git_ref() -> None:
    assert validate_git_ref(None) is None
    assert validate_git_ref("main") == "main"
    assert validate_git_ref("release/v1.0") == "release/v1.0"
    with pytest.raises(SecurityValidationError):
        validate_git_ref("main..evil")


def test_is_probably_binary() -> None:
    assert is_probably_binary(b"print('hello')\n") is False
    assert is_probably_binary(b"\x89PNG\r\n\x1a\n\x00\x00") is True
    assert is_probably_binary(b"") is False
