"""RAG Vector Indexing & Semantic Case Retrieval Engine (pgvector-ready)."""

import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize
from sqlalchemy.orm import Session

from app.models.models import KnowledgeCase

logger = logging.getLogger("cyber_sentinel_x.rag")
VECTORIZER_PATH = Path(__file__).resolve().parent / "rag_vectorizer.joblib"
_VECTORIZER_CACHE: Dict[str, Any] = {"mtime": 0.0, "bundle": None}


def _case_to_text(case: KnowledgeCase) -> str:
    return (
        f"{case.category} {case.subcategory} {case.severity} "
        f"{case.input_indicators} {case.technical_explanation} {case.recommended_action}"
    )


def build_and_index_embeddings(db: Session, batch_size: int = 250) -> Dict[str, Any]:
    """Fit TF-IDF + SVD dense embedder on verified cases and persist normalized vectors."""
    cases = (
        db.query(KnowledgeCase)
        .filter(KnowledgeCase.verification_status == "verified")
        .order_by(KnowledgeCase.id.asc())
        .all()
    )
    if not cases:
        return {"indexed": 0, "dimensions": 0}

    texts = [_case_to_text(c) for c in cases]
    vectorizer = TfidfVectorizer(max_features=2048, ngram_range=(1, 2), stop_words="english")
    tfidf_matrix = vectorizer.fit_transform(texts)

    n_components = max(1, min(64, tfidf_matrix.shape[1] - 1, max(1, len(cases) - 1)))
    svd = TruncatedSVD(n_components=n_components, random_state=42)
    dense = normalize(svd.fit_transform(tfidf_matrix))

    joblib.dump({"vectorizer": vectorizer, "svd": svd}, VECTORIZER_PATH)
    _VECTORIZER_CACHE["mtime"] = 0.0

    for idx, case in enumerate(cases):
        vec = [round(float(x), 6) for x in dense[idx]]
        case.embedding_json = json.dumps(vec)
        if (idx + 1) % batch_size == 0:
            db.flush()

    db.commit()
    logger.info("Indexed %d verified cases (%d-dim embeddings).", len(cases), n_components)
    return {"indexed": len(cases), "dimensions": n_components}


def semantic_retrieve(
    db: Session,
    query: str,
    top_k: int = 4,
    category: Optional[str] = None,
    severity: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Retrieve top-K verified knowledge cases by cosine similarity with metadata filtering."""
    if top_k <= 0:
        return []
    if not VECTORIZER_PATH.exists():
        build_and_index_embeddings(db)

    if not VECTORIZER_PATH.exists():
        return []

    mtime = VECTORIZER_PATH.stat().st_mtime
    if _VECTORIZER_CACHE["bundle"] is None or _VECTORIZER_CACHE["mtime"] != mtime:
        _VECTORIZER_CACHE["bundle"] = joblib.load(VECTORIZER_PATH)
        _VECTORIZER_CACHE["mtime"] = mtime
    bundle = _VECTORIZER_CACHE["bundle"]
    vectorizer: TfidfVectorizer = bundle["vectorizer"]
    svd: TruncatedSVD = bundle["svd"]

    q_tfidf = vectorizer.transform([query])
    q_vec = normalize(svd.transform(q_tfidf))[0]

    q = db.query(KnowledgeCase).filter(KnowledgeCase.verification_status == "verified")
    if category:
        q = q.filter(KnowledgeCase.category == category)
    if severity:
        q = q.filter(KnowledgeCase.severity == severity)
    candidates = q.all()

    scored: List[tuple[float, KnowledgeCase]] = []
    for c in candidates:
        try:
            vec = np.array(json.loads(c.embedding_json), dtype=np.float32)
            if vec.shape[0] != q_vec.shape[0]:
                continue
            sim = float(np.dot(q_vec, vec))
            scored.append((sim, c))
        except Exception:
            continue

    scored.sort(key=lambda pair: pair[0], reverse=True)
    results: List[Dict[str, Any]] = []
    for sim, c in scored[:top_k]:
        results.append({
            "case_id": c.case_id,
            "category": c.category,
            "subcategory": c.subcategory,
            "severity": c.severity,
            "expected_classification": c.expected_classification,
            "input_indicators": c.input_indicators,
            "technical_explanation": c.technical_explanation,
            "recommended_action": c.recommended_action,
            "source_reference": c.source_reference,
            "license_info": c.license_info,
            "is_synthetic": c.is_synthetic,
            "similarity": round(sim, 4),
        })
    return results
