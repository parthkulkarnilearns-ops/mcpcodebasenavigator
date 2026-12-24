"""Tests for the local Ollama MCP agent service and API routes."""

from unittest.mock import AsyncMock, patch

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.mcp_server.server import create_mcp_server
from app.schemas.agent import AgentChatRequest
from app.services.agent_service import OllamaUnavailableError, run_agent_chat
from app.services.github_service import GitHubService


def test_agent_status_online(api_client: TestClient) -> None:
    fake_response = httpx.Response(
        200,
        json={"models": [{"name": "qwen3:4b"}, {"name": "qwen3:0.6b"}]},
        request=httpx.Request("GET", "http://localhost:11434/api/tags"),
    )
    with patch("app.services.agent_service.httpx.AsyncClient.get", new=AsyncMock(return_value=fake_response)):
        res = api_client.get("/api/v1/agent/status")

    assert res.status_code == 200
    body = res.json()
    assert body["available"] is True
    assert "qwen3:4b" in body["models"]


def test_agent_status_offline(api_client: TestClient) -> None:
    with patch(
        "app.services.agent_service.httpx.AsyncClient.get",
        new=AsyncMock(side_effect=httpx.ConnectError("connection refused")),
    ):
        res = api_client.get("/api/v1/agent/status")

    assert res.status_code == 200
    body = res.json()
    assert body["available"] is False
    assert body["models"] == []
    assert "Cannot reach Ollama" in body["error"]


@pytest.mark.asyncio
async def test_run_agent_chat_executes_mcp_tools(
    test_settings: Settings,
    fake_github_client: object,
) -> None:
    gh_service = GitHubService(settings=test_settings, client=fake_github_client)
    mcp = create_mcp_server(service=gh_service)

    ollama_turns = [
        {
            "message": {
                "role": "assistant",
                "content": "",
                "tool_calls": [
                    {
                        "function": {
                            "name": "read_file",
                            "arguments": {"path": "README.md"},
                        }
                    }
                ],
            }
        },
        {
            "message": {
                "role": "assistant",
                "content": "The repository README welcomes users to MCP Codebase Navigator (`README.md`).",
            }
        },
    ]

    with patch(
        "app.services.agent_service._call_ollama_chat",
        new=AsyncMock(side_effect=ollama_turns),
    ):
        result = await run_agent_chat(
            AgentChatRequest(
                owner="octocat",
                repo="hello-world",
                message="What does the README say?",
            ),
            settings=test_settings,
            mcp_server=mcp,
        )

    assert result.repository == "octocat/hello-world"
    assert result.iterations == 2
    assert len(result.tool_calls) == 1
    assert result.tool_calls[0].tool_name == "read_file"
    assert result.tool_calls[0].is_error is False
    assert result.citations == ["README.md"]
    assert "MCP Codebase Navigator" in result.answer


def test_agent_chat_endpoint_handles_ollama_unavailable(api_client: TestClient) -> None:
    with patch(
        "app.services.agent_service._call_ollama_chat",
        new=AsyncMock(side_effect=OllamaUnavailableError("Cannot connect to local Ollama.")),
    ):
        res = api_client.post(
            "/api/v1/agent/chat",
            json={
                "owner": "octocat",
                "repo": "hello-world",
                "message": "Summarize this repo",
            },
        )

    assert res.status_code == 503
    assert res.json()["error"]["code"] == "ollama_unavailable"
