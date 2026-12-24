"""Automated static and optional local-AI bug & threat scanner."""

import json
import posixpath
import re
import time
from dataclasses import dataclass
from typing import Literal

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.core.logging import get_logger
from app.core.security import validate_owner_and_repo
from app.schemas.bug_hunter import (
    BugFinding,
    BugScanRequest,
    BugScanResponse,
    BugScanSummary,
)
from app.services.agent_service import _call_ollama_chat, check_ollama_status
from app.services.github_service import GitHubService, get_github_service

logger = get_logger(__name__)

_SCANNABLE_EXTENSIONS = {
    ".py",
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".go",
    ".java",
    ".rb",
    ".php",
    ".sh",
    ".sql",
    ".yml",
    ".yaml",
    ".json",
    ".env",
}

_IGNORED_PATH_SEGMENTS = {
    "node_modules",
    ".venv",
    "venv",
    "dist",
    "build",
    ".git",
    "__pycache__",
    "coverage",
    ".pytest_cache",
}

_IGNORED_FILENAMES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
}


@dataclass(frozen=True)
class StaticRule:
    rule_id: str
    severity: Literal["critical", "warning", "suggestion"]
    category: Literal["security", "bug", "reliability", "hygiene"]
    title: str
    description: str
    recommendation: str
    pattern: re.Pattern[str]
    skip_test_files: bool = False


_STATIC_RULES: list[StaticRule] = [
    StaticRule(
        rule_id="SEC-001",
        severity="critical",
        category="security",
        title="Potential hardcoded secret or API key",
        description="A literal token, key, or password assignment was detected in source code.",
        recommendation="Move credentials to environment variables (.env) and rotate any exposed keys.",
        pattern=re.compile(
            r"""(?:ghp_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z\-_]{20,}|AKIA[0-9A-Z]{16}|(?:api_key|secret_key|password|auth_token)\s*=\s*["'][^"'\s]{8,}["'])""",
            re.IGNORECASE,
        ),
        skip_test_files=True,
    ),
    StaticRule(
        rule_id="SEC-002",
        severity="critical",
        category="security",
        title="Dynamic code execution (eval / exec / new Function)",
        description="Executing dynamic strings as code can lead to remote code execution if input is untrusted.",
        recommendation="Replace eval/exec with safe parsing (e.g., json.loads, ast.literal_eval) or explicit dispatch.",
        pattern=re.compile(r"\b(?:eval|exec)\s*\(|\bnew\s+Function\s*\("),
        skip_test_files=True,
    ),
    StaticRule(
        rule_id="SEC-003",
        severity="critical",
        category="security",
        title="Shell command execution risk",
        description="Invoking a shell with shell=True, os.system, or child_process.exec risks command injection.",
        recommendation="Use parameterized argument lists (subprocess.run([...], shell=False) or execFile).",
        pattern=re.compile(
            r"shell\s*=\s*True|\bos\.system\s*\(|\bchild_process\.exec\s*\("
        ),
    ),
    StaticRule(
        rule_id="SEC-004",
        severity="critical",
        category="security",
        title="Unsafe deserialization (pickle / yaml.load)",
        description="Untrusted pickle or unguarded yaml.load payloads can execute arbitrary code during parsing.",
        recommendation="Use yaml.safe_load() or JSON instead of pickle/unsafe YAML loaders.",
        pattern=re.compile(r"\bpickle\.loads?\s*\(|\byaml\.load\s*\([^)]*\)"),
    ),
    StaticRule(
        rule_id="SEC-005",
        severity="critical",
        category="security",
        title="Potential DOM XSS sink",
        description="Writing raw HTML via dangerouslySetInnerHTML or innerHTML can introduce XSS vulnerabilities.",
        recommendation="Render escaped text or sanitize HTML with DOMPurify before inserting into the DOM.",
        pattern=re.compile(r"dangerouslySetInnerHTML|\.innerHTML\s*="),
    ),
    StaticRule(
        rule_id="SEC-006",
        severity="critical",
        category="security",
        title="Potential SQL injection via string interpolation",
        description="Interpolating variables directly into SQL query strings can allow SQL injection.",
        recommendation="Use parameterized queries / bind parameters instead of f-strings or string concatenation.",
        pattern=re.compile(
            r"""(?:execute|query)\s*\(\s*f["'](?:SELECT|INSERT|UPDATE|DELETE)\b""",
            re.IGNORECASE,
        ),
    ),
    StaticRule(
        rule_id="REL-001",
        severity="warning",
        category="reliability",
        title="TLS certificate verification disabled",
        description="Disabling SSL/TLS verification exposes connections to man-in-the-middle attacks.",
        recommendation="Remove verify=False / rejectUnauthorized: false and configure proper CA certificates.",
        pattern=re.compile(r"verify\s*=\s*False|rejectUnauthorized\s*:\s*false"),
    ),
    StaticRule(
        rule_id="BUG-001",
        severity="warning",
        category="bug",
        title="Broad bare except clause",
        description="A bare `except:` catches SystemExit and KeyboardInterrupt, hiding real failures.",
        recommendation="Catch specific exception classes (e.g., `except ValueError as exc:`).",
        pattern=re.compile(r"^\s*except\s*:\s*$"),
    ),
    StaticRule(
        rule_id="BUG-002",
        severity="warning",
        category="bug",
        title="Mutable default argument in function signature",
        description="Using [] or {} as a Python default argument shares state across all calls.",
        recommendation="Use `None` as the default and initialize inside the function body.",
        pattern=re.compile(r"^\s*def\s+\w+\([^)]*=\s*(?:\[\]|\{\})"),
    ),
    StaticRule(
        rule_id="BUG-003",
        severity="warning",
        category="reliability",
        title="Unresolved TODO / FIXME marker",
        description="Code contains an explicit FIXME, XXX, or HACK note indicating incomplete or fragile logic.",
        recommendation="Review and resolve the marked issue or track it in an issue tracker.",
        pattern=re.compile(r"\b(?:FIXME|XXX|HACK)\b"),
    ),
    StaticRule(
        rule_id="HYG-001",
        severity="suggestion",
        category="hygiene",
        title="Insecure HTTP URL (non-localhost)",
        description="Plaintext HTTP URL detected outside localhost; traffic may be intercepted or blocked.",
        recommendation="Use HTTPS for external endpoints where supported.",
        pattern=re.compile(r"http://(?!localhost\b|127\.0\.0\.1\b|0\.0\.0\.0\b)[A-Za-z0-9.\-]+"),
        skip_test_files=True,
    ),
]

_SEVERITY_ORDER = {"critical": 0, "warning": 1, "suggestion": 2}


def _is_test_file(path: str) -> bool:
    lower = path.lower()
    parts = lower.split("/")
    name = parts[-1]
    return (
        "test" in parts
        or "tests" in parts
        or "__tests__" in parts
        or name.startswith("test_")
        or ".test." in name
        or ".spec." in name
    )


def _is_scannable_file(path: str) -> bool:
    parts = path.split("/")
    if any(seg in _IGNORED_PATH_SEGMENTS for seg in parts[:-1]):
        return False
    filename = posixpath.basename(path)
    if filename in _IGNORED_FILENAMES:
        return False
    _, ext = posixpath.splitext(filename.lower())
    return ext in _SCANNABLE_EXTENSIONS


def _file_priority(path: str) -> tuple[int, str]:
    """Prioritize application source files over tests and config."""
    is_test = 1 if _is_test_file(path) else 0
    lower = path.lower()
    in_src = 0 if any(p in lower for p in ("src/", "app/", "routes/", "services/", "core/")) else 1
    return (is_test, in_src, path)


def _scan_file_static(path: str, content: str) -> list[BugFinding]:
    findings: list[BugFinding] = []
    is_test = _is_test_file(path)
    lines = content.splitlines()

    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if not stripped:
            continue
        for rule in _STATIC_RULES:
            if rule.skip_test_files and is_test:
                continue
            if rule.pattern.search(line):
                findings.append(
                    BugFinding(
                        id=f"{rule.rule_id}:{path}:{idx}",
                        severity=rule.severity,
                        category=rule.category,
                        source="static",
                        rule_id=rule.rule_id,
                        title=rule.title,
                        description=rule.description,
                        recommendation=rule.recommendation,
                        file_path=path,
                        line_number=idx,
                        snippet=stripped[:200],
                    )
                )
    return findings


async def _run_ai_review(
    *,
    owner: str,
    repo: str,
    file_samples: list[tuple[str, str]],
    settings: Settings,
    model_override: str | None,
) -> tuple[list[BugFinding], str | None]:
    """Optionally ask local Ollama to review sampled files for logic bugs."""
    if not file_samples:
        return [], None

    status = await check_ollama_status(settings)
    if not status.available or not status.models:
        return [], None

    model = (model_override or settings.ollama_model).strip() or status.models[0]
    if model not in status.models:
        model = status.models[0]

    compiled_context = []
    for path, text in file_samples[:6]:
        preview = "\n".join(text.splitlines()[:80])
        compiled_context.append(f"--- FILE: {path} ---\n{preview[:2000]}")

    prompt = (
        f"You are a senior security & bug reviewer analyzing `{owner}/{repo}`.\n"
        "Review the code excerpts below and return ONLY a JSON array of up to 4 real, concrete "
        "bugs or security risks you directly observe. If none, return `[]`.\n"
        "Each item must have keys: `severity` ('warning' or 'suggestion'), `category` "
        "('bug', 'security', or 'reliability'), `title`, `description`, `recommendation`, "
        "`file_path`, and `line_number` (integer or null).\n\n"
        + "\n\n".join(compiled_context)
    )

    try:
        res = await _call_ollama_chat(
            base_url=settings.ollama_base_url.rstrip("/"),
            model=model,
            messages=[{"role": "user", "content": prompt}],
            tools=None,
            timeout=min(settings.ollama_timeout, 45.0),
        )
        raw = str((res.get("message") or {}).get("content") or "").strip()
        start = raw.find("[")
        end = raw.rfind("]")
        if start == -1 or end == -1 or end <= start:
            return [], model
        parsed = json.loads(raw[start : end + 1])
        if not isinstance(parsed, list):
            return [], model

        ai_findings: list[BugFinding] = []
        for idx, item in enumerate(parsed[:4]):
            if not isinstance(item, dict) or not item.get("title") or not item.get("file_path"):
                continue
            sev = str(item.get("severity") or "suggestion").lower()
            if sev not in {"critical", "warning", "suggestion"}:
                sev = "suggestion"
            cat = str(item.get("category") or "bug").lower()
            if cat not in {"security", "bug", "reliability", "hygiene"}:
                cat = "bug"
            line_num = item.get("line_number")
            ai_findings.append(
                BugFinding(
                    id=f"AI-{idx + 1}:{item['file_path']}",
                    severity=sev,  # type: ignore[arg-type]
                    category=cat,  # type: ignore[arg-type]
                    source="ai",
                    rule_id=f"AI-00{idx + 1}",
                    title=str(item["title"])[:140],
                    description=str(item.get("description") or "")[:400],
                    recommendation=str(item.get("recommendation") or "Review this code path.")[:300],
                    file_path=str(item["file_path"]),
                    line_number=int(line_num) if isinstance(line_num, int) else None,
                )
            )
        return ai_findings, model
    except Exception as exc:
        logger.warning("Optional Ollama bug review skipped", extra={"error": str(exc)})
        return [], None


async def scan_repository_bugs(
    payload: BugScanRequest,
    *,
    github_service: GitHubService | None = None,
    settings: Settings | None = None,
) -> BugScanResponse:
    """Automatically scan repository files for bugs, risky patterns, and security threats."""
    cfg = settings or get_settings()
    gh = github_service or get_github_service()
    owner, repo = validate_owner_and_repo(payload.owner, payload.repo)

    started = time.perf_counter()
    tree = gh.get_repository_tree(owner, repo, ref=payload.ref, recursive=True)

    candidate_paths = [
        entry.path
        for entry in tree.entries
        if entry.type == "file" and _is_scannable_file(entry.path)
    ]
    candidate_paths.sort(key=_file_priority)
    selected_paths = candidate_paths[: payload.max_files]

    findings: list[BugFinding] = []
    file_samples: list[tuple[str, str]] = []

    for path in selected_paths:
        try:
            file_data = gh.read_file(owner, repo, path=path, ref=tree.ref)
        except (AppError, FileNotFoundError):
            continue
        if file_data.is_binary or not file_data.content:
            continue
        findings.extend(_scan_file_static(path, file_data.content))
        if not _is_test_file(path):
            file_samples.append((path, file_data.content))

    ai_used = False
    ai_model: str | None = None
    if payload.use_ai:
        ai_findings, ai_model = await _run_ai_review(
            owner=owner,
            repo=repo,
            file_samples=file_samples,
            settings=cfg,
            model_override=payload.model,
        )
        if ai_model is not None:
            ai_used = True
            findings.extend(ai_findings)

    findings.sort(key=lambda f: (_SEVERITY_ORDER[f.severity], f.file_path, f.line_number or 0))

    summary = BugScanSummary(
        critical=sum(1 for f in findings if f.severity == "critical"),
        warning=sum(1 for f in findings if f.severity == "warning"),
        suggestion=sum(1 for f in findings if f.severity == "suggestion"),
        total=len(findings),
    )
    duration_ms = round((time.perf_counter() - started) * 1000, 2)

    return BugScanResponse(
        repository=f"{owner}/{repo}",
        ref=tree.ref,
        files_scanned=len(selected_paths),
        total_files_in_repo=sum(1 for e in tree.entries if e.type == "file"),
        duration_ms=duration_ms,
        ai_used=ai_used,
        ai_model=ai_model,
        summary=summary,
        findings=findings,
    )
