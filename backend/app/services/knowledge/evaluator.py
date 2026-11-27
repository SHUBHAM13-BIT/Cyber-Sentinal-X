"""1,000+ Case Evaluation Engine: executes verified cases through ML & RAG pipelines and records per-case results."""

import json
import uuid
from typing import Any, Dict, List

import joblib
import numpy as np
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sqlalchemy.orm import Session

from app.models.models import (
    CaseEvaluationResult,
    CaseEvaluationRun,
    KnowledgeCase,
    ModelVersion,
)
from app.services.knowledge.ml_engine import ACTIVE_MODEL_PATH, train_and_evaluate_models
from app.services.knowledge.rag_engine import VECTORIZER_PATH, build_and_index_embeddings


def execute_1000_case_evaluation(db: Session) -> Dict[str, Any]:
    """Execute every verified case through the active ML model & RAG index and persist per-case outcomes."""
    cases = (
        db.query(KnowledgeCase)
        .filter(KnowledgeCase.verification_status == "verified")
        .order_by(KnowledgeCase.id.asc())
        .all()
    )
    if not cases:
        raise ValueError("No verified knowledge cases available for evaluation.")

    if not ACTIVE_MODEL_PATH.exists():
        train_and_evaluate_models(db)
    if not VECTORIZER_PATH.exists():
        build_and_index_embeddings(db)

    active_mv = db.query(ModelVersion).filter(ModelVersion.is_active.is_(True)).first()
    model_tag = active_mv.version_tag if active_mv else "unknown"
    pipe = joblib.load(ACTIVE_MODEL_PATH)

    rag_bundle = joblib.load(VECTORIZER_PATH)
    rag_vec = rag_bundle["vectorizer"]
    rag_svd = rag_bundle["svd"]

    # Pre-build matrix of stored embeddings for fast vectorized cosine similarity across 1,050+ cases
    valid_rag_cases: List[KnowledgeCase] = []
    emb_rows: List[List[float]] = []
    for c in cases:
        try:
            vec = json.loads(c.embedding_json)
            if isinstance(vec, list) and len(vec) > 0:
                valid_rag_cases.append(c)
                emb_rows.append(vec)
        except Exception:
            pass
    emb_matrix = np.array(emb_rows, dtype=np.float32) if emb_rows else np.zeros((0, 1), dtype=np.float32)

    texts = [f"{c.category} {c.subcategory} {c.input_indicators}" for c in cases]
    preds = pipe.predict(texts)
    probas = pipe.predict_proba(texts)

    # Batch RAG query transform
    q_vecs = rag_svd.transform(rag_vec.transform([c.input_indicators for c in cases]))
    norms = np.linalg.norm(q_vecs, axis=1, keepdims=True)
    norms[norms == 0] = 1.0
    q_normed = q_vecs / norms
    sim_matrix = q_normed @ emb_matrix.T if emb_matrix.shape[0] > 0 else np.zeros((len(cases), 0))

    y_true: List[int] = []
    y_pred: List[int] = []
    correct_cnt = 0
    incorrect_cnt = 0
    failed_cnt = 0
    rag_hits = 0
    cat_stats: Dict[str, Dict[str, int]] = {}

    run_uid = f"EVAL-{uuid.uuid4().hex[:10].upper()}"
    eval_run = CaseEvaluationRun(
        run_uid=run_uid,
        model_version=model_tag,
        dataset_version=cases[0].dataset_version,
        total_evaluated=len(cases),
        accuracy="0.0",
        precision="0.0",
        recall="0.0",
        f1_score="0.0",
        rag_hit_rate="0.0",
    )
    db.add(eval_run)
    db.commit()
    db.refresh(eval_run)

    result_rows: List[CaseEvaluationResult] = []
    for idx, c in enumerate(cases):
        expected_int = 0 if c.expected_classification == "benign" else 1
        expected_lbl = "benign" if expected_int == 0 else "threat"
        cat = c.category
        if cat not in cat_stats:
            cat_stats[cat] = {"total": 0, "correct": 0, "incorrect": 0, "failed": 0, "rag_hits": 0}
        cat_stats[cat]["total"] += 1

        try:
            pred_int = int(preds[idx])
            pred_lbl = "benign" if pred_int == 0 else "threat"
            conf = float(probas[idx][pred_int]) if probas.shape[1] > pred_int else 1.0
            is_correct = pred_int == expected_int
            y_true.append(expected_int)
            y_pred.append(pred_int)
            if is_correct:
                correct_cnt += 1
                cat_stats[cat]["correct"] += 1
            else:
                incorrect_cnt += 1
                cat_stats[cat]["incorrect"] += 1

            # RAG hit check: top match belongs to same category
            top_id = ""
            rag_hit = False
            if sim_matrix.shape[1] > 0:
                best_j = int(np.argmax(sim_matrix[idx]))
                top_case = valid_rag_cases[best_j]
                top_id = top_case.case_id
                rag_hit = top_case.category == c.category
            if rag_hit:
                rag_hits += 1
                cat_stats[cat]["rag_hits"] += 1

            result_rows.append(
                CaseEvaluationResult(
                    eval_run_id=eval_run.id,
                    case_id=c.case_id,
                    category=cat,
                    expected_label=expected_lbl,
                    predicted_label=pred_lbl,
                    is_correct=is_correct,
                    execution_error="",
                    confidence=f"{conf:.4f}",
                    rag_top_match_id=top_id,
                    rag_hit=rag_hit,
                    model_version=model_tag,
                )
            )
        except Exception as exc:
            failed_cnt += 1
            cat_stats[cat]["failed"] += 1
            result_rows.append(
                CaseEvaluationResult(
                    eval_run_id=eval_run.id,
                    case_id=c.case_id,
                    category=cat,
                    expected_label=expected_lbl,
                    predicted_label="error",
                    is_correct=False,
                    execution_error=str(exc)[:500],
                    confidence="0.0",
                    rag_top_match_id="",
                    rag_hit=False,
                    model_version=model_tag,
                )
            )

    db.bulk_save_objects(result_rows)

    acc = float(accuracy_score(y_true, y_pred)) if y_true else 0.0
    prec = float(precision_score(y_true, y_pred, zero_division=0)) if y_true else 0.0
    rec = float(recall_score(y_true, y_pred, zero_division=0)) if y_true else 0.0
    f1 = float(f1_score(y_true, y_pred, zero_division=0)) if y_true else 0.0
    rag_rate = rag_hits / max(1, len(cases))

    eval_run.correct_predictions = correct_cnt
    eval_run.incorrect_predictions = incorrect_cnt
    eval_run.failed_executions = failed_cnt
    eval_run.accuracy = f"{acc:.4f}"
    eval_run.precision = f"{prec:.4f}"
    eval_run.recall = f"{rec:.4f}"
    eval_run.f1_score = f"{f1:.4f}"
    eval_run.rag_hit_rate = f"{rag_rate:.4f}"
    eval_run.category_metrics_json = json.dumps(cat_stats)
    db.commit()
    db.refresh(eval_run)

    return {
        "run_uid": eval_run.run_uid,
        "model_version": model_tag,
        "total_evaluated": eval_run.total_evaluated,
        "correct_predictions": correct_cnt,
        "incorrect_predictions": incorrect_cnt,
        "failed_executions": failed_cnt,
        "accuracy": round(acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "rag_hit_rate": round(rag_rate, 4),
        "category_metrics": cat_stats,
    }
