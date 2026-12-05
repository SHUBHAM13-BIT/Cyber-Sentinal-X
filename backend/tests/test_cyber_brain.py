"""Tests for Cyber Intelligence Brain, MITRE ATT&CK, Knowledge Graph, Threat Hunter & Model Lab."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_brain.db"
os.environ["AI_PROVIDER"] = "deterministic"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_brain.db"
    if test_db.exists():
        test_db.unlink()
    with TestClient(app) as c:
        yield c
    if test_db.exists():
        test_db.unlink()


@pytest.fixture(scope="module")
def auth_headers(client: TestClient) -> dict:
    return {}


def test_mitre_attack_matrix_and_coverage(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/brain/mitre", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["total_techniques"] >= 9
    assert any(t["technique_id"] == "T1566" for t in body["techniques"])


def test_security_knowledge_graph_search(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/brain/graph?search=T1566", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert "nodes" in body and "edges" in body


def test_cyber_brain_correlation_provenance_separation(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/brain/correlate",
        json={"query": "SPF fail Reply-To mismatch phishing and exposed Redis port 6379"},
        headers=auth_headers,
    )
    assert r.status_code == 200
    body = r.json()
    assert "verified_evidence" in body
    assert "retrieved_knowledge" in body and len(body["retrieved_knowledge"]) >= 1
    assert "model_predictions" in body
    assert "mitre_mappings" in body and len(body["mitre_mappings"]) >= 1
    assert body["ai_hypotheses"]["is_hypothesis"] is True
    assert body["ai_hypotheses"]["requires_human_review"] is True


def test_autonomous_threat_hunter(client: TestClient, auth_headers: dict):
    # Create a high-risk scan first so threat hunter has telemetry to hunt
    client.post(
        "/api/v1/phishing/analyze",
        json={
            "raw_email": (
                "From: a@b.org\nReply-To: evil@c.org\n"
                "Subject: Urgent action\nAuthentication-Results: spf=fail; dmarc=fail\n\n"
                "http://198.51.100.1/login\n"
            )
        },
        headers=auth_headers,
    )
    r = client.post("/api/v1/brain/hunt", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["hunts_generated"] >= 1
    assert body["hunts"][0]["requires_human_review"] is True


def test_model_lab_and_continuous_improvements(client: TestClient, auth_headers: dict):
    lab = client.get("/api/v1/brain/model-lab", headers=auth_headers)
    assert lab.status_code == 200
    assert len(lab.json()["models"]) >= 1

    imp = client.get("/api/v1/brain/improvements", headers=auth_headers)
    assert imp.status_code == 200
    assert imp.json()["total_entries"] >= 5


def test_internal_agent_orchestration_api_preserved(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/agents/operations", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["summary"]["total_registered_agents"] >= 10
    assert len(body["agents"]) >= 10
    assert len(body["tasks"]) >= 10
