"""Read-only GitHub repository service backed by PyGithub and TTL caching."""

import base64
import posixpath
from datetime import datetime, timezone
from typing import Any, Literal

from github import (
    Auth,
    Github,
    GithubException,
    RateLimitExceededException,
    UnknownObjectException,
)
from github.ContentFile import ContentFile
from github.Repository import Repository

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    FileTooLargeError,
    GitHubAPIError,
    GitHubRateLimitError,
    RepositoryNotFoundError,
    ResourceNotFoundError,
    ValidationError,
)
from app.core.logging import get_logger
from app.core.security import (
    is_probably_binary,
    validate_git_ref,
    validate_owner_and_repo,
    validate_repo_path,
)
from app.schemas.common import RateLimitInfo
from app.schemas.repository import (
    DirectoryContentsResponse,
    FileContentResponse,
    LanguageStat,
    RepoConnectResponse,
    RepoLanguagesResponse,
    RepoMetadata,
    RepoOwner,
    RepoTreeResponse,
    TreeEntry,
)
from app.services.cache import TTLCache

logger = get_logger(__name__)

_EXTENSION_LANGUAGE_MAP: dict[str, str] = {
    ".py": "python",
    ".pyi": "python",
    ".ts": "typescript",
    ".tsx": "tsx",
    ".js": "javascript",
    ".jsx": "jsx",
    ".mjs": "javascript",
    ".cjs": "javascript",
    ".json": "json",
    ".jsonc": "json",
    ".yaml": "yaml",
    ".yml": "yaml",
    ".toml": "toml",
    ".ini": "ini",
    ".cfg": "ini",
    ".md": "markdown",
    ".mdx": "markdown",
    ".html": "html",
    ".htm": "html",
    ".css": "css",
    ".scss": "scss",
    ".sass": "sass",
    ".less": "less",
    ".sql": "sql",
    ".sh": "bash",
    ".bash": "bash",
    ".zsh": "bash",
    ".ps1": "powershell",
    ".rs": "rust",
    ".go": "go",
    ".java": "java",
    ".kt": "kotlin",
    ".c": "c",
    ".h": "c",
    ".cpp": "cpp",
    ".hpp": "cpp",
    ".cc": "cpp",
    ".cs": "csharp",
    ".rb": "ruby",
    ".php": "php",
    ".swift": "swift",
    ".xml": "xml",
    ".svg": "xml",
    ".dockerfile": "dockerfile",
    ".env": "dotenv",
    ".gitignore": "plaintext",
    ".txt": "plaintext",
}


def detect_language_from_path(path: str) -> str:
    """Infer syntax language identifier from a filename or extension."""
    basename = posixpath.basename(path).lower()
    if basename == "dockerfile" or basename.startswith("dockerfile."):
        return "dockerfile"
    if basename == "makefile":
        return "makefile"
    _, ext = posixpath.splitext(basename)
    return _EXTENSION_LANGUAGE_MAP.get(ext, "plaintext")


def _extract_reset_datetime(headers: dict[str, Any] | None) -> datetime | None:
    if not headers:
        return None
    raw = headers.get("x-ratelimit-reset") or headers.get("X-RateLimit-Reset")
    if not raw:
        return None
    try:
        return datetime.fromtimestamp(int(raw), tz=timezone.utc)
    except (TypeError, ValueError):
        return None


def _map_tree_entry_type(raw_type: str) -> Literal["file", "dir", "submodule", "symlink"]:
    mapping: dict[str, Literal["file", "dir", "submodule", "symlink"]] = {
        "blob": "file",
        "file": "file",
        "tree": "dir",
        "dir": "dir",
        "commit": "submodule",
        "submodule": "submodule",
        "symlink": "symlink",
    }
    return mapping.get(raw_type, "file")


class GitHubService:
    """Encapsulates safe, read-only GitHub API operations with TTL caching."""

    def __init__(self, settings: Settings | None = None, client: Github | None = None) -> None:
        self.settings = settings or get_settings()
        self._client = client
        self._cache = TTLCache(ttl_seconds=self.settings.github_cache_ttl_seconds)

    def _get_client(self) -> Github:
        if self._client is None:
            auth = Auth.Token(self.settings.github_token) if self.settings.github_token else None
            self._client = Github(
                auth=auth,
                timeout=int(self.settings.github_api_timeout),
                per_page=100,
                retry=1,
            )
        return self._client

    def _extract_rate_limit(self, exc: GithubException | None = None) -> RateLimitInfo | None:
        """Read core rate limit info from an exception or last response headers."""
        headers: dict[str, Any] | None = None
        if exc is not None and getattr(exc, "headers", None):
            headers = dict(exc.headers)
        elif self._client is not None:
            try:
                rl = self._client.rate_limiting
                if rl and len(rl) == 2 and rl[1] > 0:
                    remaining, limit = int(rl[0]), int(rl[1])
                    reset_ts = getattr(self._client, "rate_limiting_resettime", None)
                    reset_dt = (
                        datetime.fromtimestamp(int(reset_ts), tz=timezone.utc)
                        if reset_ts
                        else None
                    )
                    return RateLimitInfo(
                        limit=limit,
                        remaining=remaining,
                        used=max(0, limit - remaining),
                        reset_at=reset_dt,
                        authenticated=self.settings.has_github_token,
                    )
            except Exception:
                return None

        if not headers:
            return None
        try:
            limit = int(headers.get("x-ratelimit-limit") or headers.get("X-RateLimit-Limit") or 0)
            remaining = int(
                headers.get("x-ratelimit-remaining") or headers.get("X-RateLimit-Remaining") or 0
            )
            if limit <= 0:
                return None
            return RateLimitInfo(
                limit=limit,
                remaining=remaining,
                used=max(0, limit - remaining),
                reset_at=_extract_reset_datetime(headers),
                authenticated=self.settings.has_github_token,
            )
        except (TypeError, ValueError):
            return None

    def get_rate_limit_status(self) -> RateLimitInfo | None:
        """Fetch live GitHub rate-limit status without consuming core quota."""
        try:
            overview = self._get_client().get_rate_limit()
            # PyGithub >=2.7 uses overview.resources.core; older versions expose overview.core
            core = getattr(getattr(overview, "resources", None), "core", None) or getattr(
                overview, "core", None
            )
            if core is None:
                return None
            reset_at = getattr(core, "reset", None)
            if isinstance(reset_at, datetime) and reset_at.tzinfo is None:
                reset_at = reset_at.replace(tzinfo=timezone.utc)
            limit = int(core.limit)
            remaining = int(core.remaining)
            return RateLimitInfo(
                limit=limit,
                remaining=remaining,
                used=max(0, limit - remaining),
                reset_at=reset_at,
                authenticated=self.settings.has_github_token,
            )
        except Exception as exc:
            logger.debug("Could not fetch GitHub rate limit status", extra={"error": str(exc)})
            return None

    def _translate_github_exception(
        self,
        exc: GithubException,
        *,
        owner: str,
        repo: str,
        resource: str = "repository",
    ) -> None:
        rate_info = self._extract_rate_limit(exc)
        details: dict[str, Any] = {"repository": f"{owner}/{repo}"}
        if rate_info:
            details["rate_limit"] = rate_info.model_dump(mode="json")

        if isinstance(exc, RateLimitExceededException) or (
            exc.status == 403 and rate_info is not None and rate_info.remaining == 0
        ):
            reset_msg = (
                f" Resets at {rate_info.reset_at.isoformat()}."
                if rate_info and rate_info.reset_at
                else ""
            )
            raise GitHubRateLimitError(
                "GitHub API rate limit exceeded."
                + reset_msg
                + " Configure a backend GITHUB_TOKEN to increase the limit to 5,000 requests/hour.",
                details=details,
            ) from exc

        if isinstance(exc, UnknownObjectException) or exc.status == 404:
            if resource == "repository":
                raise RepositoryNotFoundError(
                    f"Public repository '{owner}/{repo}' was not found. "
                    "Phase 1 supports public GitHub repositories only.",
                    details=details,
                ) from exc
            raise ResourceNotFoundError(
                f"Requested {resource} was not found in '{owner}/{repo}'.",
                details=details,
            ) from exc

        if exc.status == 401:
            raise GitHubAPIError(
                "GitHub authentication failed. Check the backend GITHUB_TOKEN configuration.",
                status_code=502,
                details=details,
            ) from exc

        if exc.status == 403:
            raise GitHubAPIError(
                f"GitHub denied read access to '{owner}/{repo}'. "
                "Ensure the repository is public or check rate limits.",
                status_code=403,
                details=details,
            ) from exc

        message = "GitHub API request failed."
        if isinstance(exc.data, dict) and exc.data.get("message"):
            message = f"GitHub API error: {exc.data['message']}"
        raise GitHubAPIError(message, status_code=502, details=details) from exc

    def _fetch_repo_object(self, owner: str, repo: str) -> Repository:
        try:
            gh_repo = self._get_client().get_repo(f"{owner}/{repo}")
            if getattr(gh_repo, "private", False):
                raise RepositoryNotFoundError(
                    f"Repository '{owner}/{repo}' is private. "
                    "Phase 1 supports public repositories only."
                )
            return gh_repo
        except RepositoryNotFoundError:
            raise
        except GithubException as exc:
            self._translate_github_exception(exc, owner=owner, repo=repo, resource="repository")
            raise  # pragma: no cover

    def _build_metadata(self, gh_repo: Repository) -> RepoMetadata:
        owner_obj = gh_repo.owner
        license_obj = getattr(gh_repo, "license", None)
        license_name = getattr(license_obj, "spdx_id", None) or getattr(license_obj, "name", None)
        if license_name == "NOASSERTION":
            license_name = getattr(license_obj, "name", None)

        try:
            topics = list(gh_repo.get_topics())
        except GithubException:
            topics = list(getattr(gh_repo, "topics", None) or [])

        return RepoMetadata(
            id=int(gh_repo.id),
            name=gh_repo.name,
            full_name=gh_repo.full_name,
            owner=RepoOwner(
                login=owner_obj.login,
                avatar_url=getattr(owner_obj, "avatar_url", None),
                html_url=getattr(owner_obj, "html_url", None),
                type=getattr(owner_obj, "type", None),
            ),
            description=gh_repo.description,
            html_url=gh_repo.html_url,
            homepage=gh_repo.homepage or None,
            default_branch=gh_repo.default_branch,
            visibility=getattr(gh_repo, "visibility", None)
            or ("private" if gh_repo.private else "public"),
            private=bool(gh_repo.private),
            archived=bool(getattr(gh_repo, "archived", False)),
            fork=bool(getattr(gh_repo, "fork", False)),
            primary_language=gh_repo.language,
            license_name=license_name,
            topics=topics,
            stargazers_count=int(gh_repo.stargazers_count or 0),
            forks_count=int(gh_repo.forks_count or 0),
            watchers_count=int(gh_repo.watchers_count or 0),
            open_issues_count=int(gh_repo.open_issues_count or 0),
            size_kb=int(gh_repo.size or 0),
            created_at=gh_repo.created_at,
            updated_at=gh_repo.updated_at,
            pushed_at=gh_repo.pushed_at,
        )

    def _compute_languages(self, raw_languages: dict[str, Any]) -> tuple[list[LanguageStat], int]:
        numeric_langs = {
            str(name): count
            for name, count in raw_languages.items()
            if isinstance(count, int) and not isinstance(count, bool) and count > 0
        }
        total = sum(numeric_langs.values())
        if total <= 0:
            return [], 0
        stats = [
            LanguageStat(
                name=name,
                bytes=count,
                percentage=round((count / total) * 100, 2),
            )
            for name, count in sorted(numeric_langs.items(), key=lambda item: item[1], reverse=True)
        ]
        return stats, total

    def get_repository_info(self, owner: str, repo: str) -> tuple[RepoMetadata, RateLimitInfo | None, bool]:
        """Fetch repository metadata with TTL caching."""
        clean_owner, clean_repo = validate_owner_and_repo(owner, repo)
        cache_key = f"meta:{clean_owner.lower()}/{clean_repo.lower()}"

        def _load() -> RepoMetadata:
            logger.info("Fetching repository metadata", extra={"repo": f"{clean_owner}/{clean_repo}"})
            gh_repo = self._fetch_repo_object(clean_owner, clean_repo)
            return self._build_metadata(gh_repo)

        metadata, cached = self._cache.get_or_set(cache_key, _load)
        return metadata, self._extract_rate_limit(), cached

    def get_languages(self, owner: str, repo: str) -> RepoLanguagesResponse:
        """Fetch repository programming language breakdown."""
        clean_owner, clean_repo = validate_owner_and_repo(owner, repo)
        cache_key = f"langs:{clean_owner.lower()}/{clean_repo.lower()}"

        def _load() -> tuple[str, list[LanguageStat], int]:
            gh_repo = self._fetch_repo_object(clean_owner, clean_repo)
            try:
                raw_langs = dict(gh_repo.get_languages())
            except GithubException as exc:
                self._translate_github_exception(
                    exc, owner=clean_owner, repo=clean_repo, resource="languages"
                )
                raise  # pragma: no cover
            stats, total = self._compute_languages(raw_langs)
            return gh_repo.full_name, stats, total

        (full_name, stats, total), cached = self._cache.get_or_set(cache_key, _load)
        return RepoLanguagesResponse(
            full_name=full_name,
            total_bytes=total,
            languages=stats,
            rate_limit=self._extract_rate_limit(),
            cached=cached,
        )

    def connect_repository(self, owner: str, repo: str) -> RepoConnectResponse:
        """Connect to a public repository and return metadata plus language breakdown."""
        metadata, rate_limit, meta_cached = self.get_repository_info(owner, repo)
        langs_resp = self.get_languages(owner, repo)
        return RepoConnectResponse(
            repository=metadata,
            languages=langs_resp.languages,
            rate_limit=langs_resp.rate_limit or rate_limit,
            cached=meta_cached and langs_resp.cached,
        )

    def get_repository_tree(
        self,
        owner: str,
        repo: str,
        *,
        ref: str | None = None,
        recursive: bool = True,
    ) -> RepoTreeResponse:
        """Fetch repository file and folder tree via the Git Trees API."""
        clean_owner, clean_repo = validate_owner_and_repo(owner, repo)
        clean_ref = validate_git_ref(ref)
        cache_key = (
            f"tree:{clean_owner.lower()}/{clean_repo.lower()}:{clean_ref or 'default'}:{recursive}"
        )

        def _load() -> RepoTreeResponse:
            gh_repo = self._fetch_repo_object(clean_owner, clean_repo)
            target_ref = clean_ref or gh_repo.default_branch
            try:
                git_tree = gh_repo.get_git_tree(target_ref, recursive=recursive)
            except GithubException as exc:
                self._translate_github_exception(
                    exc, owner=clean_owner, repo=clean_repo, resource=f"git tree '{target_ref}'"
                )
                raise  # pragma: no cover

            raw_items = list(git_tree.tree or [])
            total_entries = len(raw_items)
            truncated = bool(getattr(git_tree, "truncated", False))
            max_entries = self.settings.max_tree_entries
            if total_entries > max_entries:
                raw_items = raw_items[:max_entries]
                truncated = True

            entries: list[TreeEntry] = []
            for item in raw_items:
                entry_type = _map_tree_entry_type(item.type)
                gh_kind = "tree" if entry_type == "dir" else "blob"
                entries.append(
                    TreeEntry(
                        path=item.path,
                        name=posixpath.basename(item.path),
                        type=entry_type,
                        size=int(item.size) if item.size is not None else None,
                        sha=item.sha,
                        html_url=f"{gh_repo.html_url}/{gh_kind}/{target_ref}/{item.path}",
                    )
                )

            entries.sort(key=lambda e: (0 if e.type == "dir" else 1, e.path.lower()))
            return RepoTreeResponse(
                full_name=gh_repo.full_name,
                ref=target_ref,
                total_entries=total_entries,
                returned_entries=len(entries),
                truncated=truncated,
                entries=entries,
            )

        tree_resp, cached = self._cache.get_or_set(cache_key, _load)
        return tree_resp.model_copy(
            update={"rate_limit": self._extract_rate_limit(), "cached": cached}
        )

    def list_directory_contents(
        self,
        owner: str,
        repo: str,
        *,
        path: str = "",
        ref: str | None = None,
    ) -> DirectoryContentsResponse:
        """List files and folders inside a single directory path."""
        clean_owner, clean_repo = validate_owner_and_repo(owner, repo)
        clean_path = validate_repo_path(path, allow_empty=True)
        clean_ref = validate_git_ref(ref)
        cache_key = (
            f"dir:{clean_owner.lower()}/{clean_repo.lower()}:{clean_ref or 'default'}:{clean_path}"
        )

        def _load() -> DirectoryContentsResponse:
            gh_repo = self._fetch_repo_object(clean_owner, clean_repo)
            target_ref = clean_ref or gh_repo.default_branch
            try:
                contents = gh_repo.get_contents(clean_path, ref=target_ref)
            except GithubException as exc:
                self._translate_github_exception(
                    exc,
                    owner=clean_owner,
                    repo=clean_repo,
                    resource=f"path '{clean_path or '/'}'",
                )
                raise  # pragma: no cover

            if not isinstance(contents, list):
                raise ValidationError(
                    f"Path '{clean_path}' points to a file, not a directory. "
                    "Use the file endpoint or read_file MCP tool instead."
                )

            entries: list[TreeEntry] = [
                TreeEntry(
                    path=item.path,
                    name=item.name,
                    type=_map_tree_entry_type(item.type),
                    size=int(item.size) if item.type == "file" and item.size is not None else None,
                    sha=item.sha,
                    html_url=getattr(item, "html_url", None),
                )
                for item in contents
            ]
            entries.sort(key=lambda e: (0 if e.type == "dir" else 1, e.name.lower()))
            return DirectoryContentsResponse(
                full_name=gh_repo.full_name,
                ref=target_ref,
                path=clean_path,
                entries=entries,
            )

        dir_resp, cached = self._cache.get_or_set(cache_key, _load)
        return dir_resp.model_copy(
            update={"rate_limit": self._extract_rate_limit(), "cached": cached}
        )

    def read_file(
        self,
        owner: str,
        repo: str,
        *,
        path: str,
        ref: str | None = None,
    ) -> FileContentResponse:
        """Read a single repository file safely as untrusted text data."""
        clean_owner, clean_repo = validate_owner_and_repo(owner, repo)
        clean_path = validate_repo_path(path, allow_empty=False)
        clean_ref = validate_git_ref(ref)
        cache_key = (
            f"file:{clean_owner.lower()}/{clean_repo.lower()}:{clean_ref or 'default'}:{clean_path}"
        )

        def _load() -> FileContentResponse:
            gh_repo = self._fetch_repo_object(clean_owner, clean_repo)
            target_ref = clean_ref or gh_repo.default_branch
            try:
                content_file = gh_repo.get_contents(clean_path, ref=target_ref)
            except GithubException as exc:
                self._translate_github_exception(
                    exc, owner=clean_owner, repo=clean_repo, resource=f"file '{clean_path}'"
                )
                raise  # pragma: no cover

            if isinstance(content_file, list) or not isinstance(content_file, ContentFile):
                raise ValidationError(
                    f"Path '{clean_path}' is a directory, not a file."
                )

            size = int(content_file.size or 0)
            if size > self.settings.max_file_size_bytes:
                raise FileTooLargeError(
                    f"File '{clean_path}' ({size:,} bytes) exceeds the safe read limit "
                    f"of {self.settings.max_file_size_bytes:,} bytes.",
                    details={"size": size, "max_bytes": self.settings.max_file_size_bytes},
                )

            raw_bytes = b""
            if content_file.encoding == "base64" and content_file.content is not None:
                raw_bytes = base64.b64decode(content_file.content)
            elif getattr(content_file, "decoded_content", None) is not None:
                raw_bytes = content_file.decoded_content

            if is_probably_binary(raw_bytes):
                return FileContentResponse(
                    full_name=gh_repo.full_name,
                    ref=target_ref,
                    path=content_file.path,
                    name=content_file.name,
                    sha=content_file.sha,
                    size=size,
                    encoding="binary",
                    language="binary",
                    is_binary=True,
                    content=None,
                    line_count=0,
                    html_url=getattr(content_file, "html_url", None),
                )

            text = raw_bytes.decode("utf-8", errors="replace")
            line_count = len(text.splitlines()) if text else 0
            return FileContentResponse(
                full_name=gh_repo.full_name,
                ref=target_ref,
                path=content_file.path,
                name=content_file.name,
                sha=content_file.sha,
                size=size,
                encoding="utf-8",
                language=detect_language_from_path(content_file.path),
                is_binary=False,
                content=text,
                line_count=line_count,
                html_url=getattr(content_file, "html_url", None),
            )

        file_resp, cached = self._cache.get_or_set(cache_key, _load)
        return file_resp.model_copy(
            update={"rate_limit": self._extract_rate_limit(), "cached": cached}
        )


_default_service: GitHubService | None = None


def get_github_service() -> GitHubService:
    """Return shared GitHubService instance for dependency injection."""
    global _default_service
    if _default_service is None:
        _default_service = GitHubService()
    return _default_service
