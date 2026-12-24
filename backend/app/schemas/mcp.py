"""MCP server inspection and tool invocation schemas."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class MCPToolParameter(BaseModel):
    """Simplified JSON Schema property metadata for an MCP tool argument."""

    name: str
    type: str
    description: str = ""
    required: bool = False
    default: Any = None


class MCPToolInfo(BaseModel):
    """Description of an MCP tool exposed by the server (or planned for later phases)."""

    name: str
    description: str
    status: Literal["active", "planned"] = "active"
    phase: int = 1
    read_only: bool = True
    input_schema: dict[str, Any] = Field(default_factory=dict)
    parameters: list[MCPToolParameter] = Field(default_factory=list)


class MCPServerInfo(BaseModel):
    """Overview of the official MCP server instance."""

    name: str
    sdk: str = "mcp (official Python SDK / FastMCP)"
    transport: str = "stdio"
    read_only: bool = True
    active_tools_count: int
    planned_tools_count: int
    tools: list[MCPToolInfo] = Field(default_factory=list)


class MCPToolInvokeRequest(BaseModel):
    """Arguments to execute an active MCP tool."""

    arguments: dict[str, Any] = Field(default_factory=dict)


class MCPToolInvokeResponse(BaseModel):
    """Result envelope from executing a registered MCP tool."""

    tool_name: str
    duration_ms: float
    is_error: bool = False
    result: Any = None
