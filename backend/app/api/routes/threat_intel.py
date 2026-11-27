"""Threat Intelligence & Global Threat Map routes (real scans + clearly labeled demo vectors)."""

from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.routes.dashboard import DEFAULT_GLOBE_ARCS
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import ScanRecord, User

router = APIRouter(prefix="/threat-intel", tags=["Threat Intelligence"])


@router.get("/feed")
def get_threat_intel_feed(
    severity: Optional[str] = Query(default=None, pattern=r"^(low|medium|high|critical)$"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return recorded scan intelligence alongside explicitly labeled demo global vectors."""
    query = db.query(ScanRecord).order_by(ScanRecord.created_at.desc())
    if severity:
        query = query.filter(ScanRecord.severity == severity)
    scans = query.limit(30).all()

    demo_vectors = [
        {**arc, "is_demo": True}
        for arc in DEFAULT_GLOBE_ARCS
        if not severity or arc["severity"] == severity
    ]

    return {
        "real_findings": [
            {
                "id": s.id,
                "scan_type": s.scan_type,
                "target": s.target,
                "risk_score": s.risk_score,
                "severity": s.severity,
                "summary": s.summary,
                "created_at": s.created_at.isoformat() if s.created_at else None,
                "is_demo": False,
            }
            for s in scans
        ],
        "demo_global_vectors": demo_vectors,
    }
