"""API v1 router aggregator."""

from fastapi import APIRouter

from app.api.routes import health, mcp, repositories

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(repositories.router)
api_router.include_router(mcp.router)
