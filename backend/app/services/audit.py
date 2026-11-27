"""Audit logging service for security-sensitive actions."""

from sqlalchemy.orm import Session
from app.models.models import AuditLog


def record_audit_event(
    db: Session,
    actor: str,
    action: str,
    resource_type: str,
    resource_id: str = "",
    details: str = "",
    ip_address: str = "",
) -> AuditLog:
    """Persist an immutable audit log entry."""
    entry = AuditLog(
        actor=actor,
        action=action,
        resource_type=resource_type,
        resource_id=str(resource_id),
        details=details[:2000],
        ip_address=ip_address[:64],
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry
