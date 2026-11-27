"""Tests for the Live Testing & Verification Center API."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_testing_center.db"
os.environ["AI_PROVIDER"] = "deterministic"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_testing_center.db"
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


def test_testing_dashboard_initial_not_tested(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/testing/dashboard", headers=auth_headers)
    assert r.status_code == 200
    data = r.json()
    assert data["overall"]["system_health"] == "NOT TESTED"
    assert len(data["categories"]) == 15
    assert len(data["modules"]) >= 10


def test_workstream_c_module_routed_1000_dataset(client: TestClient, auth_headers: dict):
    r = client.post("/api/v1/testing/dataset-eval", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    print("\nWORKSTREAM_C_METRICS:", body)
    assert body["total_tested"] == 1000
    assert body["failed_executions"] == 0
    assert body["accuracy"] >= 0.80
    assert body["rag_citation_correctness"] >= 0.80
