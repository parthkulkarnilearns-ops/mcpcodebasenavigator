"""Local Ollama MCP Codebase Navigator agent API routes."""

from fastapi import APIRouter

from app.schemas.agent import (
    AgentChatRequest,
    AgentChatResponse,
    OllamaStatusResponse,
)
from app.services.agent_service import check_ollama_status, run_agent_chat

router = APIRouter(prefix="/agent", tags=["Agent"])


@router.get(
    "/status",
    response_model=OllamaStatusResponse,
    summary="Check local Ollama availability and installed models",
)
async def get_agent_status() -> OllamaStatusResponse:
    return await check_ollama_status()


@router.post(
    "/chat",
    response_model=AgentChatResponse,
    summary="Ask the local Ollama MCP agent a question about a repository",
)
async def chat_with_repository(payload: AgentChatRequest) -> AgentChatResponse:
    return await run_agent_chat(payload)
