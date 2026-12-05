"""Cyber Sentinel X — FastAPI Application Entrypoint."""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.routes import (
    agents,
    ai_assistant,
    dashboard,
    incidents,
    intelligence,
    investigations,
    knowledge,
    reports,
    scanners,
    seo,
    settings as settings_routes,
    testing,
    threat_intel,
)
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.logging_config import setup_logging
from app.core.rate_limiter import RateLimiterMiddleware
from app.core.security import get_current_user
from app.services.knowledge.pipeline import ensure_initial_knowledge_base

settings = get_settings()
logger = setup_logging(settings.DEBUG)

_INSECURE_SECRET_MARKERS = ("dev-only-insecure-secret", "change-this", "changeme", "secret-key")


def _seed_initial_data() -> None:
    """Ensure a default public operator and initial knowledge base exist."""
    db = SessionLocal()
    try:
        get_current_user(db)
        ensure_initial_knowledge_base(db)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and validate production security configuration."""
    if settings.APP_ENV != "development":
        lower_key = settings.SECRET_KEY.lower()
        if any(marker in lower_key for marker in _INSECURE_SECRET_MARKERS) or len(settings.SECRET_KEY) < 32:
            raise RuntimeError("SECRET_KEY must be set to a strong random value (>=32 chars) outside development.")
    Base.metadata.create_all(bind=engine)
    _seed_initial_data()
    logger.info("Cyber Sentinel X backend started (%s).", settings.APP_ENV)
    yield
    logger.info("Cyber Sentinel X backend shutting down.")


docs_enabled = settings.APP_ENV == "development" or settings.ENABLE_DOCS
app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-Assisted Cybersecurity Intelligence & SOC Operations Platform",
    docs_url="/docs" if docs_enabled else None,
    redoc_url="/redoc" if docs_enabled else None,
    openapi_url="/openapi.json" if docs_enabled else None,
    lifespan=lifespan,
)

# Register RateLimiterMiddleware before CORSMiddleware (Starlette LIFO ensures
# CORSMiddleware wraps 429 responses too).
app.add_middleware(RateLimiterMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "X-Admin-Key"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=(), payment=()"
    response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
    if not request.url.path.startswith("/docs") and not request.url.path.startswith("/redoc"):
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    if settings.APP_ENV != "development":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled server error (%s)", type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Check server logs for details."},
    )


@app.get("/api/health", tags=["Health"])
def health_check():
    """Verify API and database connectivity."""
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception as exc:
        logger.error("Health check DB error: %s", type(exc).__name__)

    return {
        "status": "healthy" if db_ok else "degraded",
        "service": settings.APP_NAME,
        "database": "connected" if db_ok else "error",
    }


API_PREFIX = "/api/v1"
app.include_router(seo.router)  # SEO routes at root: /robots.txt, /sitemap.xml, /llms.txt
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(threat_intel.router, prefix=API_PREFIX)
app.include_router(scanners.router, prefix=API_PREFIX)
app.include_router(ai_assistant.router, prefix=API_PREFIX)
app.include_router(investigations.router, prefix=API_PREFIX)
app.include_router(incidents.router, prefix=API_PREFIX)
app.include_router(knowledge.router, prefix=API_PREFIX)
app.include_router(testing.router, prefix=API_PREFIX)
app.include_router(agents.router, prefix=API_PREFIX)
app.include_router(intelligence.router, prefix=API_PREFIX)
app.include_router(reports.router, prefix=API_PREFIX)
app.include_router(settings_routes.router, prefix=API_PREFIX)
