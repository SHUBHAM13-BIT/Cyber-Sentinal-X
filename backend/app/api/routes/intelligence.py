"""Cyber Intelligence Brain API Routes (MITRE ATT&CK, Knowledge Graph, Threat Hunter, Model Lab, Continuous Improvement)."""

from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import CaseEvaluationRun, ModelVersion, User
from app.services.audit import record_audit_event
from app.services.intelligence.knowledge_graph import build_security_knowledge_graph
from app.services.intelligence.mitre_attack import get_mitre_matrix_with_coverage
from app.services.intelligence.threat_hunter import (
    run_autonomous_threat_hunt,
    run_cyber_brain_correlation,
)

router = APIRouter(prefix="/brain", tags=["Cyber Intelligence Brain"])
PROJECT_ROOT = Path(__file__).resolve().parents[4]


class BrainCorrelateRequest(BaseModel):
    query: str = Field(min_length=3, max_length=2000)
    category: str = ""


@router.get("/mitre")
def get_mitre_attack(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return MITRE ATT&CK matrix with real detection coverage backed by verified cases & tests."""
    return get_mitre_matrix_with_coverage(db)


@router.get("/graph")
def get_knowledge_graph(
    search: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return searchable Security Knowledge Graph entities and relationships."""
    return build_security_knowledge_graph(db, search=search, entity_type=entity_type)


@router.post("/correlate")
async def correlate_with_brain(
    payload: BrainCorrelateRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Correlate query across RAG, ML, MITRE ATT&CK, Knowledge Graph, and AI hypotheses."""
    res = await run_cyber_brain_correlation(db, payload.query, payload.category)
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="brain.correlate",
        resource_type="cyber_brain",
        details=f"Query={payload.query[:80]}",
        ip_address=ip_addr,
    )
    return res


@router.post("/hunt")
async def execute_threat_hunt(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run Autonomous Threat Hunter over authorized high-risk telemetry."""
    res = await run_autonomous_threat_hunt(db)
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="brain.threat_hunt",
        resource_type="threat_hunter",
        details=f"Hunts={res['hunts_generated']}",
        ip_address=ip_addr,
    )
    return res


@router.get("/model-lab")
def get_model_performance_lab(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return Model Performance Laboratory metrics, history, and RAG evaluation stats."""
    models = db.query(ModelVersion).order_by(ModelVersion.created_at.desc()).limit(20).all()
    eval_runs = db.query(CaseEvaluationRun).order_by(CaseEvaluationRun.executed_at.desc()).limit(10).all()
    return {
        "models": [
            {
                "version_tag": m.version_tag,
                "algorithm": m.algorithm,
                "dataset_version": m.dataset_version,
                "accuracy": float(m.accuracy),
                "precision": float(m.precision),
                "recall": float(m.recall),
                "f1_score": float(m.f1_score),
                "fpr": float(m.false_positive_rate),
                "fnr": float(m.false_negative_rate),
                "is_active": m.is_active,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in models
        ],
        "evaluations": [
            {
                "run_uid": e.run_uid,
                "dataset_version": e.dataset_version,
                "total_evaluated": e.total_evaluated,
                "correct": e.correct_predictions,
                "incorrect": e.incorrect_predictions,
                "accuracy": float(e.accuracy),
                "f1_score": float(e.f1_score),
                "rag_hit_rate": float(e.rag_hit_rate),
                "executed_at": e.executed_at.isoformat() if e.executed_at else None,
            }
            for e in eval_runs
        ],
    }


@router.get("/improvements")
def get_continuous_improvements(_current_user: User = Depends(get_current_user)):
    """Return parsed Continuous Improvement Engine log entries from CONTINUOUS_IMPROVEMENT_LOG.md."""
    log_path = PROJECT_ROOT / "CONTINUOUS_IMPROVEMENT_LOG.md"
    entries = []
    if log_path.exists():
        for line in log_path.read_text(encoding="utf-8").splitlines():
            if line.startswith("| `CI-"):
                parts = [p.strip() for p in line.strip("|").split("|")]
                if len(parts) >= 8:
                    entries.append({
                        "id": parts[0].strip("`"),
                        "severity": parts[1],
                        "agent": parts[2].strip("`"),
                        "issue": parts[3],
                        "root_cause": parts[4],
                        "fix": parts[5],
                        "files": parts[6],
                        "status": parts[7],
                    })
    return {"total_entries": len(entries), "entries": entries}
