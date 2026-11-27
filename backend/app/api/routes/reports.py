"""Reports & Historical Analytics routes (PDF + JSON export)."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Investigation, ScanRecord, User
from app.services.reporting import generate_security_pdf

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])


@router.get("/summary")
def get_analytics_summary(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return historical analytics and scan distribution for reporting."""
    scans = db.query(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(50).all()
    investigations = db.query(Investigation).order_by(Investigation.updated_at.desc()).limit(50).all()

    by_type = dict(
        db.query(ScanRecord.scan_type, func.count(ScanRecord.id))
        .group_by(ScanRecord.scan_type)
        .all()
    )
    by_severity = dict(
        db.query(ScanRecord.severity, func.count(ScanRecord.id))
        .group_by(ScanRecord.severity)
        .all()
    )

    return {
        "total_scans": len(scans),
        "total_investigations": len(investigations),
        "scans_by_type": by_type,
        "scans_by_severity": by_severity,
        "recent_scans": [
            {
                "id": s.id,
                "scan_type": s.scan_type,
                "target": s.target,
                "risk_score": s.risk_score,
                "severity": s.severity,
                "summary": s.summary,
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
            for s in scans[:20]
        ],
    }


@router.get("/export/pdf")
def export_pdf_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate and download a PDF security assessment report."""
    scans = db.query(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(25).all()
    investigations = db.query(Investigation).order_by(Investigation.updated_at.desc()).limit(25).all()
    pdf_bytes = generate_security_pdf(scans, investigations, current_user.username)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=cyber-sentinel-x-report.pdf"},
    )
