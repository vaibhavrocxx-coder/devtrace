import time
from collections import defaultdict
from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


from app.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach strict HTTP security headers to all DevTrace responses."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        response.headers["X-XSS-Protection"] = "0"
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        if settings.SESSION_COOKIE_SECURE:
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )
        return response


class InMemoryRateLimiter:
    """Sliding-window rate limiter for authentication endpoints."""

    def __init__(self, max_requests: int = 25, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, list[float]] = defaultdict(list)

    def reset(self) -> None:
        self._hits.clear()

    def is_allowed(self, key: str) -> bool:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        recent = [ts for ts in self._hits[key] if ts > cutoff]
        if len(recent) >= self.max_requests:
            self._hits[key] = recent
            return False
        recent.append(now)
        self._hits[key] = recent
        return True


rate_limiter = InMemoryRateLimiter(max_requests=25, window_seconds=60)


class AuthRateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limit brute-force attempts on /api/auth/login and /api/auth/register."""

    PROTECTED_PATHS = {"/api/auth/login", "/api/auth/register"}

    async def dispatch(self, request: Request, call_next):
        if request.method == "POST" and request.url.path in self.PROTECTED_PATHS:
            client_ip = request.client.host if request.client else "unknown"
            key = f"{client_ip}:{request.url.path}"
            if not rate_limiter.is_allowed(key):
                return JSONResponse(
                    status_code=429,
                    content={
                        "error": True,
                        "message": "Too many authentication attempts. Please try again in a minute.",
                    },
                )
        return await call_next(request)
