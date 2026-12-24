"""Bridge exposing registered FastMCP tools and roadmap metadata to FastAPI."""

import json
import time
from typing import Any

from mcp.server.fastmcp import FastMCP

from app.core.exceptions import ResourceNotFoundError, ValidationError
from app.mcp_server.server import mcp_server as default_mcp_server
from app.schemas.mcp import (
    MCPServerInfo,
    MCPToolInfo,
    MCPToolInvokeResponse,
    MCPToolParameter,
)

# Future-phase tools documented transparently as planned (never faked)
PLANNED_TOOLS: list[MCPToolInfo] = [
    MCPToolInfo(
        name="search_code",
        description="Search symbols, functions, and text across an indexed repository.",
        status="planned",
        phase=2,
        read_only=True,
    ),
    MCPToolInfo(
        name="get_dependencies",
        description="Extract imports, package dependencies, and internal module edges.",
        status="planned",
        phase=2,
        read_only=True,
    ),
    MCPToolInfo(
        name="get_file_relationships",
        description="Return upstream callers and downstream dependencies for a file.",
        status="planned",
        phase=2,
        read_only=True,
    ),
    MCPToolInfo(
        name="analyze_repository",
        description="Run full repository AST parsing, architecture classification, and indexing.",
        status="planned",
        phase=3,
        read_only=True,
    ),
]


def _extract_parameters(schema: dict[str, Any]) -> list[MCPToolParameter]:
    properties = schema.get("properties") or {}
    required_names = set(schema.get("required") or [])
    params: list[MCPToolParameter] = []
    for name, prop in properties.items():
        if not isinstance(prop, dict):
            continue
        prop_type = prop.get("type")
        if not prop_type and "anyOf" in prop:
            types = [item.get("type") for item in prop["anyOf"] if isinstance(item, dict) and item.get("type")]
            prop_type = " | ".join(types) if types else "any"
        params.append(
            MCPToolParameter(
                name=name,
                type=str(prop_type or "any"),
                description=str(prop.get("description") or ""),
                required=name in required_names,
                default=prop.get("default"),
            )
        )
    return params


async def get_mcp_server_info(server: FastMCP | None = None) -> MCPServerInfo:
    """Inspect tools directly from the official FastMCP server instance."""
    target = server or default_mcp_server
    sdk_tools = await target.list_tools()

    active_tools: list[MCPToolInfo] = []
    for tool in sdk_tools:
        schema = tool.inputSchema if isinstance(tool.inputSchema, dict) else {}
        active_tools.append(
            MCPToolInfo(
                name=tool.name,
                description=tool.description or "",
                status="active",
                phase=1,
                read_only=True,
                input_schema=schema,
                parameters=_extract_parameters(schema),
            )
        )

    all_tools = [*active_tools, *PLANNED_TOOLS]
    return MCPServerInfo(
        name=target.name,
        active_tools_count=len(active_tools),
        planned_tools_count=len(PLANNED_TOOLS),
        tools=all_tools,
    )


def _unwrap_mcp_call_result(raw_result: Any) -> Any:
    """Convert FastMCP call_tool output into clean JSON-serializable data."""
    # FastMCP may return (content_blocks, structured_dict) or a list of TextContent
    if isinstance(raw_result, tuple) and len(raw_result) == 2:
        blocks, structured = raw_result
        if structured is not None:
            return structured
        raw_result = blocks

    if isinstance(raw_result, list) and len(raw_result) > 0:
        first = raw_result[0]
        text = getattr(first, "text", None)
        if isinstance(text, str):
            try:
                return json.loads(text)
            except json.JSONDecodeError:
                return text
        return [getattr(item, "text", str(item)) for item in raw_result]

    return raw_result


async def invoke_mcp_tool(
    tool_name: str,
    arguments: dict[str, Any],
    server: FastMCP | None = None,
) -> MCPToolInvokeResponse:
    """Execute an active tool through the official FastMCP server interface."""
    target = server or default_mcp_server
    sdk_tools = await target.list_tools()
    registered_names = {tool.name for tool in sdk_tools}

    if tool_name not in registered_names:
        planned_names = {tool.name for tool in PLANNED_TOOLS}
        if tool_name in planned_names:
            raise ValidationError(
                f"MCP tool '{tool_name}' is planned for a later phase and is not active in Phase 1."
            )
        raise ResourceNotFoundError(f"MCP tool '{tool_name}' is not registered.")

    started = time.perf_counter()
    try:
        raw_output = await target.call_tool(tool_name, arguments)
    except Exception as exc:
        duration_ms = round((time.perf_counter() - started) * 1000, 2)
        return MCPToolInvokeResponse(
            tool_name=tool_name,
            duration_ms=duration_ms,
            is_error=True,
            result={"ok": False, "error": {"code": "tool_argument_error", "message": str(exc)}},
        )

    duration_ms = round((time.perf_counter() - started) * 1000, 2)
    payload = _unwrap_mcp_call_result(raw_output)
    is_error = isinstance(payload, dict) and payload.get("ok") is False
    return MCPToolInvokeResponse(
        tool_name=tool_name,
        duration_ms=duration_ms,
        is_error=is_error,
        result=payload,
    )
