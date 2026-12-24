"""FastAPI application entrypoint for MCP Codebase Navigator."""

import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.api.routes.health import health_check
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, get_logger

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings: Settings = app.state.settings
    logger.info(
        "Starting MCP Codebase Navigator API",
        extra={
            "version": settings.app_version,
            "environment": settings.app_env,
            "github_token_configured": settings.has_github_token,
            "mcp_server": settings.mcp_server_name,
        },
    )
    yield
    logger.info("Shutting down MCP Codebase Navigator API")


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application."""
    cfg = settings or get_settings()
    configure_logging(cfg.log_level)

    app = FastAPI(
        title=cfg.app_name,
        version=cfg.app_version,
        description=(
            "Phase 1 API and official Model Context Protocol (MCP) server for "
            "exploring public GitHub repositories safely in read-only mode."
        ),
        lifespan=lifespan,
    )
    app.state.settings = cfg

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    @app.middleware("http")
    async def security_headers_and_logging(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        started = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"

        if request.url.path != "/health":
            logger.info(
                "HTTP request",
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": response.status_code,
                    "duration_ms": elapsed_ms,
                },
            )
        return response

    register_exception_handlers(app)

    # Root convenience routes
    @app.get("/", tags=["Root"], summary="API root overview")
    async def root() -> dict[str, object]:
        return {
            "name": cfg.app_name,
            "tagline": "Understand Any Codebase. Detect What Matters. Navigate Smarter.",
            "version": cfg.app_version,
            "phase": 1,
            "docs_url": "/docs",
            "api_prefix": "/api/v1",
        }

    app.add_api_route("/health", health_check, tags=["Health"], methods=["GET"])
    app.include_router(api_router, prefix="/api/v1")

    return app


app = create_app()
