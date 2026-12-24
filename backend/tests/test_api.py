"""Integration tests for FastAPI routes."""

from fastapi.testclient import TestClient


def test_root_and_health_endpoints(api_client: TestClient) -> None:
    root_res = api_client.get("/")
    assert root_res.status_code == 200
    assert root_res.json()["phase"] == 1
    assert root_res.headers["X-Content-Type-Options"] == "nosniff"
    assert root_res.headers["X-Frame-Options"] == "DENY"

    health_res = api_client.get("/api/v1/health?include_rate_limit=true")
    assert health_res.status_code == 200
    body = health_res.json()
    assert body["status"] == "ok"
    assert body["mcp_tools_available"] >= 4
    assert body["rate_limit"]["remaining"] == 58


def test_connect_repo_endpoint(api_client: TestClient) -> None:
    res = api_client.post(
        "/api/v1/repos/connect",
        json={"repository": "https://github.com/octocat/hello-world"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["repository"]["full_name"] == "octocat/hello-world"
    assert body["languages"][0]["name"] == "Python"


def test_connect_repo_rejects_invalid_url(api_client: TestClient) -> None:
    res = api_client.post(
        "/api/v1/repos/connect",
        json={"repository": "https://gitlab.com/octocat/hello-world"},
    )
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "validation_error"


def test_repo_tree_contents_and_file_endpoints(api_client: TestClient) -> None:
    tree_res = api_client.get("/api/v1/repos/octocat/hello-world/tree")
    assert tree_res.status_code == 200
    assert tree_res.json()["returned_entries"] == 3

    contents_res = api_client.get("/api/v1/repos/octocat/hello-world/contents")
    assert contents_res.status_code == 200
    assert len(contents_res.json()["entries"]) == 2

    file_res = api_client.get("/api/v1/repos/octocat/hello-world/file?path=README.md")
    assert file_res.status_code == 200
    assert "MCP Codebase Navigator" in file_res.json()["content"]


def test_file_endpoint_blocks_path_traversal(api_client: TestClient) -> None:
    res = api_client.get("/api/v1/repos/octocat/hello-world/file?path=../secret.env")
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "security_validation_error"


def test_mcp_tools_listing_endpoint(api_client: TestClient) -> None:
    res = api_client.get("/api/v1/mcp/tools")
    assert res.status_code == 200
    data = res.json()
    assert data["active_tools_count"] == 4
    assert data["planned_tools_count"] == 4
