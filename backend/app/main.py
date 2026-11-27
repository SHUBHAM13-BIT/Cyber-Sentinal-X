"""Cyber Sentinel X — FastAPI Application Entrypoint."""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.routes import (
    ai_assistant,
    auth,
    dashboard,
    investigations,
    reports,
    scanners,
    settings as settings_routes,
)
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.core.logging_config import setup_logging
from app.core.rate_limiter import RateLimiterMiddleware
from app.core.security import hash_password
from app.models.models import User

settings = get_settings()
logger = setup_logging(settings.DEBUG)


def _seed_default_analyst() -> None:
    """Create a default demo analyst account if no users exist yet."""
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            demo_user = User(
                email="analyst@cybersentinel.local",
                username="analyst",
                hashed_password=hash_password("SentinelX!2026"),
                role="admin",
                is_active=True,
            )
            db.add(demo_user)
            db.commit()
            logger.info("Seeded default SOC analyst account (username: 'analyst').")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and seed initial data on startup."""
    Base.metadata.create_all(bind=engine)
    _seed_default_analyst()
    logger.info("Cyber Sentinel X backend started (%s).", settings.APP_ENV)
    yield
    logger.info("Cyber Sentinel X backend shutting down.")


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-Assisted Cybersecurity Intelligence & SOC Operations Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimiterMiddleware)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled server error: %s", exc)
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
        logger.error("Health check DB error: %s", exc)

    return {
        "status": "healthy" if db_ok else "degraded",
        "service": settings.APP_NAME,
        "database": "connected" if db_ok else "error",
    }


API_PREFIX = "/api/v1"
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(scanners.router, prefix=API_PREFIX)
app.include_router(ai_assistant.router, prefix=API_PREFIX)
app.include_router(investigations.router, prefix=API_PREFIX)
app.include_router(reports.router, prefix=API_PREFIX)
app.include_router(settings_routes.router, prefix=API_PREFIX)
