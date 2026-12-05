"""Incident Management CRUD & containment routes."""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Incident, User
from app.schemas.schemas import IncidentCreate, IncidentOut, IncidentUpdate
from app.services.audit import record_audit_event

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.get("", response_model=List[IncidentOut])
def list_incidents(
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """List tracked security incidents."""
    return db.query(Incident).order_by(Incident.updated_at.desc()).limit(limit).all()


@router.post("", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
def create_incident(
    payload: IncidentCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new security incident."""
    inc = Incident(
        title=payload.title,
        category=payload.category,
        severity=payload.severity,
        status="open",
        affected_asset=payload.affected_asset,
        containment_notes=payload.containment_notes,
        assigned_to=payload.assigned_to,
        created_by=current_user.username,
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="incident.create",
        resource_type="incident",
        resource_id=str(inc.id),
        details=f"Title={inc.title} | Severity={inc.severity}",
        ip_address=ip_addr,
    )
    return inc


@router.patch("/{incident_id}", response_model=IncidentOut)
def update_incident(
    incident_id: int,
    payload: IncidentUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update incident status, severity, containment notes, or assignment."""
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incident not found")

    changes = payload.model_dump(exclude_unset=True)
    for k, v in changes.items():
        setattr(inc, k, v)
    db.commit()
    db.refresh(inc)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="incident.update",
        resource_type="incident",
        resource_id=str(inc.id),
        details=f"Updated: {', '.join(changes.keys())}",
        ip_address=ip_addr,
    )
    return inc
