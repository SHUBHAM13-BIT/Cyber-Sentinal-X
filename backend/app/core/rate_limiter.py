"""In-memory sliding-window rate limiter middleware with proxy-aware IP extraction."""

import ipaddress
import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings

EXPENSIVE_PATHS = (
    "/api/v1/testing/run",
    "/api/v1/testing/dataset-eval",
    "/api/v1/knowledge/train",
    "/api/v1/knowledge/evaluate",
    "/api/v1/network/analyze",
    "/api/v1/brain/hunt",
)


def _extract_client_ip(request: Request) -> str:
    """Resolve client IP safely, respecting X-Forwarded-For only from reverse proxies."""
    peer_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        try:
            peer_obj = ipaddress.ip_address(peer_ip)
            is_proxy = peer_obj.is_private or peer_obj.is_loopback
        except ValueError:
            is_proxy = False
        if is_proxy:
            # Render appends the connecting client IP on the rightmost proxy hop
            candidate = forwarded.split(",")[-1].strip()
            try:
                ipaddress.ip_address(candidate)
                return candidate
            except ValueError:
                pass
    return peer_ip


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """Sliding-window per-IP rate limiter for API endpoints."""

    def __init__(self, app):
        super().__init__(app)
        self.settings = get_settings()
        self._requests: Dict[str, Deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        path = request.url.path
        if path in ("/api/health", "/docs", "/openapi.json", "/robots.txt", "/sitemap.xml", "/llms.txt"):
            return await call_next(request)

        client_ip = _extract_client_ip(request)
        is_expensive = path in EXPENSIVE_PATHS and request.method == "POST"
        bucket_key = f"{client_ip}:heavy" if is_expensive else client_ip
        now = time.monotonic()
        window = self.settings.RATE_LIMIT_WINDOW_SECONDS
        limit = min(10, self.settings.RATE_LIMIT_REQUESTS) if is_expensive else self.settings.RATE_LIMIT_REQUESTS

        bucket = self._requests[bucket_key]
        while bucket and bucket[0] <= now - window:
            bucket.popleft()

        if len(self._requests) > 2000:
            stale = [ip for ip, dq in self._requests.items() if not dq or dq[-1] <= now - window]
            for ip in stale:
                del self._requests[ip]

        if len(bucket) >= limit:
            return JSONResponse(
                status_code=429,
                content={"detail": "Rate limit exceeded. Please retry shortly."},
            )

        bucket.append(now)
        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - len(bucket)))
        return response
