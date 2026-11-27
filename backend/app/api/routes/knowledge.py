"""Scalable AI Training & Cybersecurity Knowledge Engine API routes."""

import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import DatasetVersion, KnowledgeCase, ModelVersion, User
from app.services.audit import record_audit_event
from app.services.knowledge.ml_engine import predict_threat, train_and_evaluate_models
from app.services.knowledge.pipeline import ingest_cases_batch
from app.services.knowledge.rag_engine import build_and_index_embeddings, semantic_retrieve

router = APIRouter(prefix="/knowledge", tags=["Knowledge & Training Engine"])


class RagSearchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=20)
    category: Optional[str] = None
    severity: Optional[str] = None


class CaseIngestItem(BaseModel):
    category: str = Field(min_length=2, max_length=64)
    subcategory: str = Field(min_length=2, max_length=100)
    input_indicators: str = Field(min_length=5, max_length=5000)
    expected_classification: str = Field(min_length=2, max_length=64)
    severity: str = Field(pattern=r"^(low|medium|high|critical)$")
    technical_explanation: str = Field(min_length=5, max_length=5000)
    recommended_action: str = Field(min_length=5, max_length=5000)
    source_reference: str = Field(min_length=3, max_length=255)
    license_info: str = Field(min_length=2, max_length=120)
    is_synthetic: bool = True


class BatchIngestRequest(BaseModel):
    dataset_version: str = Field(default="v1.1.0", max_length=32)
    cases: List[CaseIngestItem] = Field(min_length=1, max_length=500)


class PredictRequest(BaseModel):
    indicators: str = Field(min_length=5, max_length=5000)
    category: str = ""


@router.get("/dashboard")
def get_training_dashboard(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return real-time statistics for the Training Intelligence Dashboard."""
    total_cases = db.query(func.count(KnowledgeCase.id)).scalar() or 0
    verified_cases = (
        db.query(func.count(KnowledgeCase.id))
        .filter(KnowledgeCase.verification_status == "verified")
        .scalar()
        or 0
    )
    pending_cases = (
        db.query(func.count(KnowledgeCase.id))
        .filter(KnowledgeCase.verification_status == "pending")
        .scalar()
        or 0
    )
    indexed_cases = (
        db.query(func.count(KnowledgeCase.id))
        .filter(KnowledgeCase.embedding_json != "[]")
        .scalar()
        or 0
    )

    by_category = dict(
        db.query(KnowledgeCase.category, func.count(KnowledgeCase.id))
        .group_by(KnowledgeCase.category)
        .all()
    )
    sources = [
        r[0]
        for r in db.query(KnowledgeCase.source_reference).distinct().limit(20).all()
    ]
    versions = db.query(DatasetVersion).order_by(DatasetVersion.created_at.desc()).all()
    models = db.query(ModelVersion).order_by(ModelVersion.created_at.desc()).limit(10).all()
    active_model = next((m for m in models if m.is_active), models[0] if models else None)

    return {
        "cases": {
            "total": total_cases,
            "verified": verified_cases,
            "pending": pending_cases,
            "by_category": by_category,
            "sources": sources,
        },
        "vector_db": {
            "engine": "TF-IDF + SVD Cosine Index (pgvector-ready)",
            "indexed_cases": indexed_cases,
            "embedding_progress_pct": round((indexed_cases / max(1, verified_cases)) * 100, 1),
        },
        "dataset_versions": [
            {
                "version": v.version,
                "total_cases": v.total_cases,
                "verified_cases": v.verified_cases,
                "notes": v.notes,
                "created_at": v.created_at.isoformat() if v.created_at else None,
            }
            for v in versions
        ],
        "active_model": {
            "version_tag": active_model.version_tag,
            "algorithm": active_model.algorithm,
            "accuracy": float(active_model.accuracy),
            "precision": float(active_model.precision),
            "recall": float(active_model.recall),
            "f1_score": float(active_model.f1_score),
            "false_positive_rate": float(active_model.false_positive_rate),
            "false_negative_rate": float(active_model.false_negative_rate),
            "confusion_matrix": json.loads(active_model.confusion_matrix_json),
            "train_count": active_model.train_count,
            "val_count": active_model.val_count,
            "test_count": active_model.test_count,
        }
        if active_model
        else None,
        "model_history": [
            {
                "version_tag": m.version_tag,
                "algorithm": m.algorithm,
                "dataset_version": m.dataset_version,
                "accuracy": float(m.accuracy),
                "f1_score": float(m.f1_score),
                "is_active": m.is_active,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in models
        ],
    }


@router.post("/search")
def search_knowledge_cases(
    payload: RagSearchRequest,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Semantic RAG retrieval across verified cybersecurity cases."""
    results = semantic_retrieve(
        db,
        query=payload.query,
        top_k=payload.top_k,
        category=payload.category,
        severity=payload.severity,
    )
    return {"query": payload.query, "count": len(results), "results": results}


@router.post("/ingest", status_code=status.HTTP_201_CREATED)
def ingest_knowledge_cases(
    payload: BatchIngestRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Validate, deduplicate, and ingest a batch of cybersecurity cases (defaults to pending review)."""
    items = [c.model_dump() for c in payload.cases]
    res = ingest_cases_batch(db, items, dataset_version=payload.dataset_version)
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="knowledge.ingest",
        resource_type="knowledge_case",
        details=f"Inserted={res['inserted']} | Duplicates={res['duplicates_skipped']}",
        ip_address=ip_addr,
    )
    return res


@router.post("/cases/{case_id}/verify")
def verify_knowledge_case(
    case_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Human-in-the-loop verification of a pending case, followed by incremental RAG re-indexing."""
    case = db.query(KnowledgeCase).filter(KnowledgeCase.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Case not found")

    case.verification_status = "verified"
    db.commit()
    build_and_index_embeddings(db)

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="knowledge.verify",
        resource_type="knowledge_case",
        resource_id=case_id,
        details="Case verified and indexed",
        ip_address=ip_addr,
    )
    return {"case_id": case_id, "verification_status": "verified"}


@router.post("/train")
def trigger_ml_training(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Train & evaluate specialized ML classifiers with promotion gate."""
    res = train_and_evaluate_models(db)
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="knowledge.train",
        resource_type="model_version",
        resource_id=res["version_tag"],
        details=f"Algo={res['algorithm']} | F1={res['metrics']['f1_score']} | Promoted={res['promoted']}",
        ip_address=ip_addr,
    )
    return res


@router.post("/predict")
def predict_with_active_model(
    payload: PredictRequest,
    _current_user: User = Depends(get_current_user),
):
    """Run live ML classification on security indicators using the promoted model."""
    return predict_threat(payload.indicators, payload.category)
