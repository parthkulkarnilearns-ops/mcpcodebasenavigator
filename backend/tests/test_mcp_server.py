"""Tests for the official FastMCP server tools and registry bridge."""

import pytest

from app.core.exceptions import ResourceNotFoundError, ValidationError
from app.mcp_server.registry import get_mcp_server_info, invoke_mcp_tool
from app.mcp_server.server import create_mcp_server
from app.services.github_service import GitHubService


@pytest.mark.asyncio
async def test_mcp_server_registers_phase1_tools(github_service: GitHubService) -> None:
    server = create_mcp_server(service=github_service)
    info = await get_mcp_server_info(server)
    active_names = {tool.name for tool in info.tools if tool.status == "active"}
    planned_names = {tool.name for tool in info.tools if tool.status == "planned"}

    assert {"get_repository_info", "list_repository_files", "read_file", "get_repository_languages"}.issubset(
        active_names
    )
    assert "analyze_repository" in planned_names


@pytest.mark.asyncio
async def test_invoke_get_repository_info_tool(github_service: GitHubService) -> None:
    server = create_mcp_server(service=github_service)
    response = await invoke_mcp_tool(
        "get_repository_info",
        {"owner": "octocat", "repo": "hello-world"},
        server=server,
    )
    assert response.is_error is False
    assert response.result["ok"] is True
    assert response.result["repository"]["full_name"] == "octocat/hello-world"


@pytest.mark.asyncio
async def test_invoke_list_and_read_tools(github_service: GitHubService) -> None:
    server = create_mcp_server(service=github_service)
    list_res = await invoke_mcp_tool(
        "list_repository_files",
        {"owner": "octocat", "repo": "hello-world", "recursive": False},
        server=server,
    )
    assert list_res.is_error is False
    assert len(list_res.result["entries"]) == 2

    read_res = await invoke_mcp_tool(
        "read_file",
        {"owner": "octocat", "repo": "hello-world", "path": "README.md"},
        server=server,
    )
    assert read_res.is_error is False
    assert "untrusted_content_notice" in read_res.result
    assert "MCP Codebase Navigator" in read_res.result["content"]


@pytest.mark.asyncio
async def test_invoke_blocks_traversal_and_planned_tools(github_service: GitHubService) -> None:
    server = create_mcp_server(service=github_service)
    bad = await invoke_mcp_tool(
        "read_file",
        {"owner": "octocat", "repo": "hello-world", "path": "../../etc/passwd"},
        server=server,
    )
    assert bad.is_error is True
    assert bad.result["error"]["code"] == "security_validation_error"

    with pytest.raises(ValidationError):
        await invoke_mcp_tool("analyze_repository", {}, server=server)

    with pytest.raises(ResourceNotFoundError):
        await invoke_mcp_tool("does_not_exist", {}, server=server)
