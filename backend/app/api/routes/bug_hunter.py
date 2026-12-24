"""Automated bug and threat scanning routes."""

from fastapi import APIRouter, Depends

from app.schemas.bug_hunter import BugScanRequest, BugScanResponse
from app.services.bug_hunter_service import scan_repository_bugs
from app.services.github_service import GitHubService, get_github_service

router = APIRouter(prefix="/bug-hunter", tags=["Bug Hunter"])


@router.post(
    "/scan",
    response_model=BugScanResponse,
    summary="Automatically scan a connected repository for bugs and security threats",
)
async def scan_repository(
    payload: BugScanRequest,
    github_service: GitHubService = Depends(get_github_service),
) -> BugScanResponse:
    return await scan_repository_bugs(payload, github_service=github_service)
