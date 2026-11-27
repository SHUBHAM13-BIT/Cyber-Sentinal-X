"""SOC Dashboard overview and telemetry routes."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import AuditLog, Investigation, ScanRecord, TestRun, User
from app.services.ai.provider import AIProviderRouter

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

# Baseline geographic threat telemetry hubs for the 3D Global Threat Globe
DEFAULT_GLOBE_ARCS = [
    {"id": "arc-1", "source": "Frankfurt SOC", "srcLat": 50.11, "srcLng": 8.68, "target": "US-East Core", "dstLat": 39.04, "dstLng": -77.48, "severity": "high", "category": "Phishing Campaign"},
    {"id": "arc-2", "source": "Singapore Node", "srcLat": 1.35, "srcLng": 103.82, "target": "Tokyo Gateway", "dstLat": 35.68, "dstLng": 139.69, "severity": "critical", "category": "Credential Stuffing"},
    {"id": "arc-3", "source": "Sao Paulo Edge", "srcLat": -23.55, "srcLng": -46.63, "target": "London Hub", "dstLat": 51.50, "dstLng": -0.12, "severity": "medium", "category": "TLS Probe"},
    {"id": "arc-4", "source": "Mumbai Relay", "srcLat": 19.07, "srcLng": 72.87, "target": "Sydney Cloud", "dstLat": -33.86, "dstLng": 151.20, "severity": "high", "category": "Port Recon"},
    {"id": "arc-5", "source": "Toronto DC", "srcLat": 43.65, "srcLng": -79.38, "target": "Frankfurt SOC", "dstLat": 50.11, "srcLng": 8.68, "severity": "low", "category": "CVE Telemetry"},
]


@router.get("/overview")
def get_dashboard_overview(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return real-time SOC statistics, recent scans, investigations, and 3D globe telemetry."""
    total_scans = db.query(func.count(ScanRecord.id)).scalar() or 0
    total_investigations = db.query(func.count(Investigation.id)).scalar() or 0
    open_investigations = (
        db.query(func.count(Investigation.id))
        .filter(Investigation.status.in_(["open", "in_progress"]))
        .scalar()
        or 0
    )
    avg_risk = db.query(func.avg(ScanRecord.risk_score)).scalar()
    avg_risk_score = round(float(avg_risk), 1) if avg_risk is not None else 0.0

    severity_rows = (
        db.query(ScanRecord.severity, func.count(ScanRecord.id))
        .group_by(ScanRecord.severity)
        .all()
    )
    severity_breakdown = {"critical": 0, "high": 0, "medium": 0, "low": 0}
    for sev, count in severity_rows:
        if sev in severity_breakdown:
            severity_breakdown[sev] = count

    type_rows = (
        db.query(ScanRecord.scan_type, func.count(ScanRecord.id))
        .group_by(ScanRecord.scan_type)
        .all()
    )
    scan_type_breakdown = {stype: count for stype, count in type_rows}

    recent_scans = (
        db.query(ScanRecord)
        .order_by(ScanRecord.created_at.desc())
        .limit(8)
        .all()
    )

    recent_investigations = (
        db.query(Investigation)
        .order_by(Investigation.updated_at.desc())
        .limit(5)
        .all()
    )

    recent_audit_count = db.query(func.count(AuditLog.id)).scalar() or 0
    ai_status = AIProviderRouter().provider_status()

    latest_test_run = db.query(TestRun).order_by(TestRun.started_at.desc()).first()
    if not latest_test_run or latest_test_run.total_tests == 0:
        verification_state = "attention_required"
        verification_detail = "No automated test run recorded yet"
    elif latest_test_run.failed > 0 or latest_test_run.skipped > 0:
        verification_state = "attention_required"
        verification_detail = f"{latest_test_run.failed} failed, {latest_test_run.skipped} skipped"
    else:
        verification_state = "verified"
        verification_detail = f"{latest_test_run.passed}/{latest_test_run.total_tests} tests passed"

    return {
        "metrics": {
            "total_scans": total_scans,
            "total_investigations": total_investigations,
            "open_investigations": open_investigations,
            "average_risk_score": avg_risk_score,
            "audit_events": recent_audit_count,
        },
        "severity_breakdown": severity_breakdown,
        "scan_type_breakdown": scan_type_breakdown,
        "recent_scans": [
            {
                "id": s.id,
                "scan_type": s.scan_type,
                "target": s.target,
                "risk_score": s.risk_score,
                "severity": s.severity,
                "summary": s.summary,
                "created_by": s.created_by,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in recent_scans
        ],
        "recent_investigations": [
            {
                "id": inv.id,
                "title": inv.title,
                "severity": inv.severity,
                "status": inv.status,
                "assigned_to": inv.assigned_to,
                "updated_at": inv.updated_at.isoformat() if inv.updated_at else None,
            }
            for inv in recent_investigations
        ],
        "globe_arcs": DEFAULT_GLOBE_ARCS,
        "system_health": {
            "api_status": "operational",
            "database_status": "connected",
            "ai_provider": ai_status["active_provider"],
            "verification_state": verification_state,
            "verification_detail": verification_detail,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        },
    }
