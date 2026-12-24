"""Input validation and security safeguards for untrusted repository inputs."""

import posixpath
import re
from urllib.parse import urlparse

from app.core.exceptions import SecurityValidationError, ValidationError

# GitHub username/organization rules: 1-39 chars, alphanumeric or single hyphen
_OWNER_PATTERN = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$")
# GitHub repository names: alphanumeric, dot, underscore, hyphen (1-100 chars)
_REPO_PATTERN = re.compile(r"^[A-Za-z0-9._-]{1,100}$")
# Safe git ref pattern (branch, tag, or commit SHA) — disallows traversal & control chars
_REF_PATTERN = re.compile(r"^[A-Za-z0-9._/\-]{1,255}$")
# Drive letters like C: or UNC prefixes
_WINDOWS_DRIVE_PATTERN = re.compile(r"^[A-Za-z]:")


def parse_github_repo_input(raw_input: str) -> tuple[str, str]:
    """Parse either ``owner/repo`` or a ``https://github.com/owner/repo`` URL.

    Raises ``ValidationError`` if the input does not match a valid public GitHub
    repository identifier.
    """
    value = raw_input.strip()
    if not value:
        raise ValidationError("Repository URL or owner/repo identifier is required.")

    if value.startswith(("http://", "https://")):
        parsed = urlparse(value)
        if parsed.scheme != "https":
            raise ValidationError("Only HTTPS GitHub repository URLs are accepted.")
        if parsed.hostname not in {"github.com", "www.github.com"}:
            raise ValidationError("Only github.com repository URLs are supported in Phase 1.")
        parts = [part for part in parsed.path.split("/") if part]
        if len(parts) < 2:
            raise ValidationError("GitHub URL must include both owner and repository name.")
        owner, repo = parts[0], parts[1]
    else:
        parts = [part for part in value.split("/") if part]
        if len(parts) != 2:
            raise ValidationError(
                "Enter a repository as 'owner/repo' or 'https://github.com/owner/repo'."
            )
        owner, repo = parts[0], parts[1]

    if repo.endswith(".git"):
        repo = repo[:-4]

    return validate_owner_and_repo(owner, repo)


def validate_owner_and_repo(owner: str, repo: str) -> tuple[str, str]:
    """Validate GitHub owner and repository name strictly."""
    clean_owner = owner.strip()
    clean_repo = repo.strip()

    if not _OWNER_PATTERN.match(clean_owner):
        raise SecurityValidationError(
            "Invalid GitHub owner name.",
            details={"owner": clean_owner},
        )
    if (
        not _REPO_PATTERN.match(clean_repo)
        or clean_repo in {".", ".."}
        or ".." in clean_repo
    ):
        raise SecurityValidationError(
            "Invalid GitHub repository name.",
            details={"repo": clean_repo},
        )
    return clean_owner, clean_repo


def validate_git_ref(ref: str | None) -> str | None:
    """Validate an optional git branch name, tag, or commit SHA."""
    if ref is None:
        return None
    clean_ref = ref.strip()
    if not clean_ref:
        return None
    if (
        "\x00" in clean_ref
        or ".." in clean_ref
        or clean_ref.startswith("/")
        or clean_ref.endswith("/")
        or clean_ref.endswith(".lock")
        or "\\" in clean_ref
        or not _REF_PATTERN.match(clean_ref)
    ):
        raise SecurityValidationError("Invalid git ref parameter.")
    return clean_ref


def validate_repo_path(path: str, *, allow_empty: bool = True) -> str:
    """Normalize and validate a relative path inside a repository.

    Blocks path traversal (``..``), null bytes, backslashes, absolute paths,
    and Windows drive prefixes.
    """
    if "\x00" in path:
        raise SecurityValidationError("Null bytes are not allowed in repository paths.")
    if "\\" in path:
        raise SecurityValidationError("Backslashes are not allowed in repository paths.")

    stripped = path.strip()
    if not stripped or stripped == ".":
        if allow_empty:
            return ""
        raise ValidationError("A non-empty file path is required.")

    if stripped.startswith("/") or _WINDOWS_DRIVE_PATTERN.match(stripped):
        raise SecurityValidationError("Absolute paths are not allowed.")

    # Reject raw traversal segments before normalization
    raw_segments = stripped.split("/")
    if any(seg in {"..", ""} for seg in raw_segments if seg != ""):
        raise SecurityValidationError("Path traversal segments ('..') are not allowed.")

    normalized = posixpath.normpath(stripped).lstrip("/")
    if normalized == ".":
        if allow_empty:
            return ""
        raise ValidationError("A non-empty file path is required.")

    if normalized.startswith("..") or "/../" in normalized or normalized == "..":
        raise SecurityValidationError("Path traversal outside repository root is forbidden.")

    return normalized


def is_probably_binary(content: bytes) -> bool:
    """Heuristically detect binary payloads without executing them."""
    if not content:
        return False
    sample = content[:8192]
    if b"\x00" in sample:
        return True
    try:
        sample.decode("utf-8")
        return False
    except UnicodeDecodeError:
        return True
