"""In-memory sliding-window rate limiter middleware."""

import time
from collections import defaultdict, deque
from typing import Deque, Dict

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """Sliding-window per-IP rate limiter for API endpoints."""

    def __init__(self, app):
        super().__init__(app)
        self.settings = get_settings()
        self._requests: Dict[str, Deque[float]] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        if request.url.path in ("/api/health", "/docs", "/openapi.json"):
            return await call_next(request)

        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        window = self.settings.RATE_LIMIT_WINDOW_SECONDS
        limit = self.settings.RATE_LIMIT_REQUESTS

        bucket = self._requests[client_ip]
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
