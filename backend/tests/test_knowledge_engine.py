"""Tests for the Scalable AI Training & Cybersecurity Knowledge Engine (1,050+ cases, RAG, ML)."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_knowledge.db"
os.environ["AI_PROVIDER"] = "deterministic"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_knowledge.db"
    if test_db.exists():
        test_db.unlink()
    with TestClient(app) as c:
        yield c
    if test_db.exists():
        test_db.unlink()


@pytest.fixture(scope="module")
def auth_headers(client: TestClient) -> dict:
    resp = client.post(
        "/api/v1/auth/login",
        json={"username": "analyst", "password": "SentinelX!2026"},
    )
    assert resp.status_code == 200
    return {"Authorization": f"Bearer {resp.json()['access_token']}"}


def test_knowledge_1050_cases_and_category_minimums(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/knowledge/dashboard", headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert data["cases"]["total"] >= 1000
    assert data["cases"]["verified"] >= 1000

    cats = data["cases"]["by_category"]
    assert cats["phishing_detection"] >= 200
    assert cats["url_domain_analysis"] >= 150
    assert cats["network_intrusion_detection"] >= 175
    assert cats["vulnerability_analysis"] >= 150
    assert cats["malware_classification"] >= 100
    assert cats["email_security"] >= 75
    assert cats["security_incident_investigation"] >= 100
    assert cats["ai_assisted_security_analysis"] >= 50
    assert data["vector_db"]["embedding_progress_pct"] == 100.0


def test_rag_semantic_retrieval_and_filtering(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/knowledge/search",
        json={"query": "SPF fail Reply-To mismatch phishing", "top_k": 3, "category": "phishing_detection"},
        headers=auth_headers,
    )
    assert r.status_code == 200
    body = r.json()
    assert body["count"] == 3
    assert all(c["category"] == "phishing_detection" for c in body["results"])
    assert all(c["is_synthetic"] is True for c in body["results"])


def test_ai_assistant_includes_rag_citations(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/ai/analyze",
        json={"prompt": "Publicly exposed Redis port 6379 without authentication", "mode": "remediate"},
        headers=auth_headers,
    )
    assert r.status_code == 200
    body = r.json()
    assert len(body["citations"]) >= 1
    assert "RAG Knowledge Citations" in body["analysis"]


def test_ml_training_evaluation_and_prediction(client: TestClient, auth_headers: dict):
    train_resp = client.post("/api/v1/knowledge/train", headers=auth_headers)
    assert train_resp.status_code == 200
    t = train_resp.json()
    assert t["train_count"] > 600
    assert t["test_count"] > 100
    assert t["metrics"]["f1_score"] >= 0.85

    pred_resp = client.post(
        "/api/v1/knowledge/predict",
        json={"indicators": "Publicly exposed Redis port 6379 without authentication", "category": "network_intrusion_detection"},
        headers=auth_headers,
    )
    assert pred_resp.status_code == 200
    assert pred_resp.json()["available"] is True
    assert pred_resp.json()["prediction"] == "threat"


def test_batch_ingestion_dedup_and_verification(client: TestClient, auth_headers: dict):
    import uuid
    uid = uuid.uuid4().hex[:8]
    case_payload = {
        "dataset_version": "v1.1.0",
        "cases": [
            {
                "category": "phishing_detection",
                "subcategory": "oauth_consent_phish",
                "input_indicators": f"Unique OAuth consent phishing test indicator {uid}",
                "expected_classification": "phishing_detection:oauth_consent_phish",
                "severity": "high",
                "technical_explanation": "Malicious OAuth app requests offline_access scope.",
                "recommended_action": "Revoke app consent and alert identity team.",
                "source_reference": "https://attack.mitre.org/techniques/T1528/",
                "license_info": "CC-BY-4.0",
                "is_synthetic": True,
            }
        ],
    }
    first = client.post("/api/v1/knowledge/ingest", json=case_payload, headers=auth_headers)
    assert first.status_code == 201
    assert first.json()["inserted"] == 1

    # Duplicate ingestion must be skipped
    second = client.post("/api/v1/knowledge/ingest", json=case_payload, headers=auth_headers)
    assert second.status_code == 201
    assert second.json()["inserted"] == 0
    assert second.json()["duplicates_skipped"] == 1


def test_1050_case_evaluation_pipeline(client: TestClient, auth_headers: dict):
    ev = client.post("/api/v1/knowledge/evaluate", headers=auth_headers)
    assert ev.status_code == 200
    body = ev.json()
    assert body["total_evaluated"] >= 1000
    assert body["failed_executions"] == 0
    assert body["f1_score"] >= 0.85
    assert body["rag_hit_rate"] >= 0.85

    fetched = client.get("/api/v1/knowledge/evaluations?limit=20", headers=auth_headers)
    assert fetched.status_code == 200
    assert fetched.json()["latest_run"]["total_evaluated"] >= 1000
    assert len(fetched.json()["results"]) == 20
