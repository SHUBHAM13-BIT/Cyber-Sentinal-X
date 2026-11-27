"""Comprehensive backend API, security, DB, and module test suite."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path and use an isolated test SQLite DB
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_cyber_sentinel.db"
os.environ["AI_PROVIDER"] = "deterministic"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_cyber_sentinel.db"
    if test_db.exists():
        test_db.unlink()
    with TestClient(app) as c:
        yield c
    if test_db.exists():
        test_db.unlink()


def _auth_headers(client: TestClient) -> dict:
    resp = client.post(
        "/api/v1/auth/login",
        json={"username": "analyst", "password": "SentinelX!2026"},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_check(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"


def test_auth_required_for_protected_routes(client: TestClient):
    resp = client.get("/api/v1/dashboard/overview")
    assert resp.status_code == 401


def test_register_and_me(client: TestClient):
    import uuid
    uname = f"qa_analyst_{uuid.uuid4().hex[:6]}"
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": f"{uname}@cybersentinel.org",
            "username": uname,
            "password": "StrongPassword!123",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["username"] == uname

    # Verify RBAC: non-admin 'analyst' cannot access admin-only audit-logs or host test runner
    audit_denied = client.get("/api/v1/settings/audit-logs", headers={"Authorization": f"Bearer {token}"})
    assert audit_denied.status_code == 403
    run_denied = client.post("/api/v1/testing/run", headers={"Authorization": f"Bearer {token}"})
    assert run_denied.status_code == 403


def test_phishing_analysis(client: TestClient):
    headers = _auth_headers(client)
    raw_email = (
        "From: Support <alert@bank-verify.example>\n"
        "Reply-To: attacker@evil.example\n"
        "Subject: URGENT ACTION: Verify your account\n"
        "Authentication-Results: spf=fail; dkim=none; dmarc=fail\n\n"
        "Click http://198.51.100.10/login immediately.\n"
    )
    resp = client.post("/api/v1/phishing/analyze", json={"raw_email": raw_email}, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["risk_score"] >= 50
    assert data["severity"] in ("high", "critical")
    assert len(data["suspicious_urls"]) >= 1
    assert "Deterministic Security Analysis" in data["ai_analysis"]


def test_url_scanner_blocks_private_ssrf(client: TestClient):
    headers = _auth_headers(client)
    resp = client.post(
        "/api/v1/url/scan",
        json={"url": "http://127.0.0.1:8000", "authorized": True},
        headers=headers,
    )
    assert resp.status_code == 400
    assert "SSRF" in resp.json()["detail"]


def test_network_requires_authorization(client: TestClient):
    headers = _auth_headers(client)
    resp = client.post(
        "/api/v1/network/analyze",
        json={"target": "example.com", "authorized": False},
        headers=headers,
    )
    assert resp.status_code == 403


def test_vulnerability_search_fallback_or_live(client: TestClient):
    headers = _auth_headers(client)
    resp = client.get("/api/v1/vulnerabilities/search?q=OpenSSH", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "results" in data
    assert data["count"] >= 1


def test_ai_assistant_deterministic(client: TestClient):
    headers = _auth_headers(client)
    resp = client.post(
        "/api/v1/ai/analyze",
        json={"prompt": "Explain SPF failure and exposed port 6379", "mode": "remediate"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["provider"] == "deterministic"


def test_investigations_and_pdf_report(client: TestClient):
    headers = _auth_headers(client)
    inv = client.post(
        "/api/v1/investigations",
        json={"title": "Test Phishing Incident", "severity": "high", "description": "QA test"},
        headers=headers,
    )
    assert inv.status_code == 201
    inv_id = inv.json()["id"]

    ev = client.post(
        f"/api/v1/investigations/{inv_id}/events",
        json={"event_type": "evidence", "description": "Captured malicious header"},
        headers=headers,
    )
    assert ev.status_code == 201

    upd = client.patch(
        f"/api/v1/investigations/{inv_id}",
        json={"status": "contained"},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "contained"

    pdf = client.get("/api/v1/reports/export/pdf", headers=headers)
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")


def test_dashboard_and_settings_audit(client: TestClient):
    headers = _auth_headers(client)
    dash = client.get("/api/v1/dashboard/overview", headers=headers)
    assert dash.status_code == 200
    assert dash.json()["metrics"]["total_scans"] >= 1

    status_resp = client.get("/api/v1/settings/status", headers=headers)
    assert status_resp.status_code == 200
    assert status_resp.json()["database_engine"] == "sqlite"

    audit = client.get("/api/v1/settings/audit-logs", headers=headers)
    assert audit.status_code == 200
    assert len(audit.json()) >= 1
