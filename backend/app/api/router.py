"""API v1 router aggregator."""

from fastapi import APIRouter

from app.api.routes import agent, bug_hunter, health, mcp, repositories

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(repositories.router)
api_router.include_router(mcp.router)
api_router.include_router(agent.router)
api_router.include_router(bug_hunter.router)
