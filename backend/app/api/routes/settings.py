"""Settings, integration status, and audit log routes."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.models import AuditLog, User
from app.services.ai.provider import AIProviderRouter

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("/status")
def get_integration_status(_current_user: User = Depends(get_current_user)):
    """Return non-secret configuration and integration status."""
    settings = get_settings()
    ai_status = AIProviderRouter().provider_status()
    db_type = "postgresql" if settings.normalized_database_url.startswith("postgresql") else "sqlite"

    return {
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "database_engine": db_type,
        "rate_limit": {
            "requests": settings.RATE_LIMIT_REQUESTS,
            "window_seconds": settings.RATE_LIMIT_WINDOW_SECONDS,
        },
        "ai": ai_status,
        "threat_intel": {
            "native_dns_ssl_email": True,
            "nvd_cve_api": True,
            "nvd_api_key_configured": bool(settings.NVD_API_KEY),
            "virustotal_configured": bool(settings.VIRUSTOTAL_API_KEY),
            "abuseipdb_configured": bool(settings.ABUSEIPDB_API_KEY),
        },
    }


def _mask_ip(ip_val: str) -> str:
    """Mask client IP addresses in public audit log output."""
    if not ip_val:
        return ""
    if "." in ip_val:
        parts = ip_val.split(".")
        return ".".join(parts[:2] + ["xxx", "xxx"]) if len(parts) == 4 else "redacted"
    if ":" in ip_val:
        return ip_val.split(":")[0] + ":xxxx::"
    return "redacted"


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    _current_user: User = Depends(require_role("admin")),
):
    """Return recent security audit log entries."""
    logs = (
        db.query(AuditLog)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": log.id,
            "actor": log.actor,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "details": log.details,
            "ip_address": _mask_ip(log.ip_address),
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]
