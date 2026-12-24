"""Tests for the automated Bug & Threat Hunter scanner."""

from fastapi.testclient import TestClient

from app.services.bug_hunter_service import _scan_file_static


def test_static_scanner_detects_critical_and_warning_issues() -> None:
    sample_code = (
        "import subprocess\n"
        "def run_cmd(user_input, items=[]):\n"
        "    subprocess.run(user_input, shell=True)\n"
        "    try:\n"
        "        return eval(user_input)\n"
        "    except:\n"
        "        return None\n"
    )
    findings = _scan_file_static("app/runner.py", sample_code)
    rule_ids = {f.rule_id for f in findings}

    assert "SEC-002" in rule_ids  # eval()
    assert "SEC-003" in rule_ids  # shell=True
    assert "BUG-001" in rule_ids  # bare except
    assert "BUG-002" in rule_ids  # mutable default


def test_bug_hunter_scan_endpoint(api_client: TestClient) -> None:
    res = api_client.post(
        "/api/v1/bug-hunter/scan",
        json={
            "owner": "octocat",
            "repo": "hello-world",
            "use_ai": False,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["repository"] == "octocat/hello-world"
    assert body["files_scanned"] >= 1
    assert body["ai_used"] is False
    assert "summary" in body
    assert isinstance(body["findings"], list)
