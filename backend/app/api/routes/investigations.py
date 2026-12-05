"""Investigation & Incident Management routes."""

import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Investigation, InvestigationEvent, User
from app.schemas.schemas import (
    InvestigationCreate,
    InvestigationEventCreate,
    InvestigationEventOut,
    InvestigationOut,
    InvestigationUpdate,
)
from app.services.audit import record_audit_event

router = APIRouter(prefix="/investigations", tags=["Investigations"])


@router.get("", response_model=List[InvestigationOut])
def list_investigations(
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """List security investigations with timeline events."""
    return db.query(Investigation).order_by(Investigation.updated_at.desc()).limit(limit).all()


@router.post("", response_model=InvestigationOut, status_code=status.HTTP_201_CREATED)
def create_investigation(
    payload: InvestigationCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new security investigation and initial timeline entry."""
    inv = Investigation(
        title=payload.title,
        description=payload.description,
        severity=payload.severity,
        status="open",
        assigned_to=payload.assigned_to,
        created_by=current_user.username,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)

    init_event = InvestigationEvent(
        investigation_id=inv.id,
        event_type="note",
        description=f"Investigation opened with severity '{payload.severity}'",
        evidence_json="{}",
        actor=current_user.username,
    )
    db.add(init_event)
    db.commit()
    db.refresh(inv)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="investigation.create",
        resource_type="investigation",
        resource_id=str(inv.id),
        details=f"Title={inv.title} | Severity={inv.severity}",
        ip_address=ip_addr,
    )
    return inv


@router.patch("/{investigation_id}", response_model=InvestigationOut)
def update_investigation(
    investigation_id: int,
    payload: InvestigationUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update investigation status, severity, or assignment."""
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found")

    changes = payload.model_dump(exclude_unset=True)
    for field, val in changes.items():
        setattr(inv, field, val)
    db.commit()
    db.refresh(inv)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="investigation.update",
        resource_type="investigation",
        resource_id=str(inv.id),
        details=f"Updated fields: {', '.join(changes.keys())}",
        ip_address=ip_addr,
    )
    return inv


@router.post("/{investigation_id}/events", response_model=InvestigationEventOut, status_code=status.HTTP_201_CREATED)
def add_investigation_event(
    investigation_id: int,
    payload: InvestigationEventCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Append a timeline event or evidence item to an investigation."""
    inv = db.query(Investigation).filter(Investigation.id == investigation_id).first()
    if not inv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Investigation not found")

    ev = InvestigationEvent(
        investigation_id=inv.id,
        event_type=payload.event_type,
        description=payload.description,
        evidence_json=json.dumps(payload.evidence or {}),
        actor=current_user.username,
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="investigation.event_add",
        resource_type="investigation",
        resource_id=str(inv.id),
        details=f"Event={payload.event_type}",
        ip_address=ip_addr,
    )
    return ev
