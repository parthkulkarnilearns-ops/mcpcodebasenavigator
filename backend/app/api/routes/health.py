"""Health and readiness endpoints."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.mcp_server.registry import get_mcp_server_info
from app.schemas.common import HealthResponse
from app.services.github_service import GitHubService, get_github_service

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Check backend and MCP health")
async def health_check(
    include_rate_limit: bool = False,
    settings: Settings = Depends(get_settings),
    gh_service: GitHubService = Depends(get_github_service),
) -> HealthResponse:
    mcp_info = await get_mcp_server_info()
    rate_limit = gh_service.get_rate_limit_status() if include_rate_limit else None
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        phase=1,
        github_token_configured=settings.has_github_token,
        mcp_server_name=mcp_info.name,
        mcp_tools_available=mcp_info.active_tools_count,
        rate_limit=rate_limit,
    )
