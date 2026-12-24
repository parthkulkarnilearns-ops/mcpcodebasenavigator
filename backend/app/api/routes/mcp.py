"""MCP server inspection and live tool invocation routes."""

from fastapi import APIRouter

from app.mcp_server.registry import get_mcp_server_info, invoke_mcp_tool
from app.schemas.mcp import MCPServerInfo, MCPToolInvokeRequest, MCPToolInvokeResponse

router = APIRouter(prefix="/mcp", tags=["MCP Server"])


@router.get(
    "/tools",
    response_model=MCPServerInfo,
    summary="Inspect active and planned MCP tools",
)
async def list_mcp_tools() -> MCPServerInfo:
    return await get_mcp_server_info()


@router.post(
    "/tools/{tool_name}/invoke",
    response_model=MCPToolInvokeResponse,
    summary="Invoke an active read-only MCP tool",
)
async def run_mcp_tool(
    tool_name: str,
    payload: MCPToolInvokeRequest,
) -> MCPToolInvokeResponse:
    return await invoke_mcp_tool(tool_name, payload.arguments)
