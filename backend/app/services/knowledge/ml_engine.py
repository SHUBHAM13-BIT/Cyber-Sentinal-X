"""Specialized ML Classification & Evaluation Pipeline (Random Forest / Logistic Regression)."""

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.pipeline import Pipeline
from sqlalchemy.orm import Session

from app.models.models import KnowledgeCase, ModelVersion

logger = logging.getLogger("cyber_sentinel_x.ml")
ACTIVE_MODEL_PATH = Path(__file__).resolve().parent / "active_model.joblib"
_MODEL_CACHE: Dict[str, Any] = {"mtime": 0.0, "pipe": None}


def _binary_target(case: KnowledgeCase) -> int:
    """1 = Threat/Malicious/Actionable, 0 = Benign/Low-Risk Baseline."""
    return 0 if case.expected_classification == "benign" else 1


def train_and_evaluate_models(db: Session, dataset_version: str = "v1.0.0") -> Dict[str, Any]:
    """Train candidate ML classifiers on train split, evaluate on held-out test split, and apply promotion gate."""
    verified = (
        db.query(KnowledgeCase)
        .filter(KnowledgeCase.verification_status == "verified")
        .all()
    )
    train_cases = [c for c in verified if c.split_group == "train"]
    val_cases = [c for c in verified if c.split_group == "val"]
    test_cases = [c for c in verified if c.split_group == "test"]

    if len(train_cases) < 20 or len(test_cases) < 10:
        raise ValueError("Insufficient verified cases across train/test splits for ML training.")

    X_train = [f"{c.category} {c.subcategory} {c.input_indicators}" for c in train_cases]
    y_train = np.array([_binary_target(c) for c in train_cases])

    X_test = [f"{c.category} {c.subcategory} {c.input_indicators}" for c in test_cases]
    y_test = np.array([_binary_target(c) for c in test_cases])

    candidates = {
        "LogisticRegression": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=1500, ngram_range=(1, 2))),
            ("clf", LogisticRegression(max_iter=500, class_weight="balanced", random_state=42)),
        ]),
        "RandomForest": Pipeline([
            ("tfidf", TfidfVectorizer(max_features=1500, ngram_range=(1, 2))),
            ("clf", RandomForestClassifier(n_estimators=120, class_weight="balanced", random_state=42)),
        ]),
    }

    best_name = ""
    best_pipe = None
    best_metrics: Dict[str, Any] = {}

    for name, pipe in candidates.items():
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        acc = float(accuracy_score(y_test, preds))
        prec = float(precision_score(y_test, preds, zero_division=0))
        rec = float(recall_score(y_test, preds, zero_division=0))
        f1 = float(f1_score(y_test, preds, zero_division=0))
        cm = confusion_matrix(y_test, preds, labels=[0, 1])
        tn, fp, fn, tp = (int(cm[0, 0]), int(cm[0, 1]), int(cm[1, 0]), int(cm[1, 1]))
        fpr = fp / max(1, fp + tn)
        fnr = fn / max(1, fn + tp)

        if not best_metrics or f1 > best_metrics["f1_score"]:
            best_name = name
            best_pipe = pipe
            best_metrics = {
                "accuracy": round(acc, 4),
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1_score": round(f1, 4),
                "false_positive_rate": round(fpr, 4),
                "false_negative_rate": round(fnr, 4),
                "confusion_matrix": cm.tolist(),
            }

    # Promotion gate: never replace a better-performing active model with a weaker one
    current_active = db.query(ModelVersion).filter(ModelVersion.is_active.is_(True)).first()
    should_promote = True
    if current_active and float(current_active.f1_score) > best_metrics["f1_score"]:
        should_promote = False

    if should_promote and best_pipe is not None:
        if current_active:
            current_active.is_active = False
        joblib.dump(best_pipe, ACTIVE_MODEL_PATH)

    tag = f"csx-{best_name.lower()}-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    mv = ModelVersion(
        version_tag=tag,
        algorithm=best_name,
        dataset_version=dataset_version,
        train_count=len(train_cases),
        val_count=len(val_cases),
        test_count=len(test_cases),
        accuracy=f"{best_metrics['accuracy']:.4f}",
        precision=f"{best_metrics['precision']:.4f}",
        recall=f"{best_metrics['recall']:.4f}",
        f1_score=f"{best_metrics['f1_score']:.4f}",
        false_positive_rate=f"{best_metrics['false_positive_rate']:.4f}",
        false_negative_rate=f"{best_metrics['false_negative_rate']:.4f}",
        confusion_matrix_json=json.dumps(best_metrics["confusion_matrix"]),
        is_active=should_promote,
    )
    db.add(mv)
    db.commit()
    db.refresh(mv)

    return {
        "version_tag": mv.version_tag,
        "algorithm": mv.algorithm,
        "promoted": should_promote,
        "train_count": mv.train_count,
        "val_count": mv.val_count,
        "test_count": mv.test_count,
        "metrics": best_metrics,
    }


def predict_threat(indicators: str, category: str = "") -> Dict[str, Any]:
    """Run live ML classification using the active promoted model (mtime-cached)."""
    if not ACTIVE_MODEL_PATH.exists():
        return {"available": False, "detail": "No trained model artifact found."}

    mtime = ACTIVE_MODEL_PATH.stat().st_mtime
    if _MODEL_CACHE["pipe"] is None or _MODEL_CACHE["mtime"] != mtime:
        _MODEL_CACHE["pipe"] = joblib.load(ACTIVE_MODEL_PATH)
        _MODEL_CACHE["mtime"] = mtime
    pipe = _MODEL_CACHE["pipe"]
    text = f"{category} {indicators}".strip()
    pred = int(pipe.predict([text])[0])
    proba = pipe.predict_proba([text])[0]
    threat_prob = float(proba[1]) if len(proba) > 1 else float(pred)

    return {
        "available": True,
        "prediction": "threat" if pred == 1 else "benign",
        "threat_probability": round(threat_prob, 4),
    }
