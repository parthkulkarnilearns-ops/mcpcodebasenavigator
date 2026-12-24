"""Entrypoint to run the MCP Codebase Navigator server over stdio.

Usage:
    python -m app.mcp_server
"""

from app.mcp_server.server import create_mcp_server


def main() -> None:
    server = create_mcp_server()
    server.run(transport="stdio")


if __name__ == "__main__":
    main()
