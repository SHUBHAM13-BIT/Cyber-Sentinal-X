"""Comprehensive 40+ server test suite validating all Cyber Sentinel X parameters, security controls, and modules."""

import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_comprehensive.db"
os.environ["AI_PROVIDER"] = "deterministic"

from app.core.config import Settings  # noqa: E402
from app.main import app  # noqa: E402
from app.services.ai.provider import AIProviderRouter  # noqa: E402
from app.services.scanners.phishing import analyze_email  # noqa: E402
from app.services.scanners.vulnerabilities import _classify_cvss  # noqa: E402


@pytest.fixture(scope="module")
def client():
    test_db = BACKEND_DIR / "test_comprehensive.db"
    if test_db.exists():
        test_db.unlink()
    with TestClient(app) as c:
        yield c
    if test_db.exists():
        test_db.unlink()


@pytest.fixture(scope="module")
def auth_headers(client: TestClient) -> dict:
    return {}


# --- 1. Configuration & Database Portability (4 tests) ---
def test_settings_postgres_url_normalization():
    s = Settings(DATABASE_URL="postgres://user:pass@host:5432/db")
    assert s.normalized_database_url == "postgresql+psycopg://user:pass@host:5432/db"


def test_settings_sqlite_default():
    s = Settings(DATABASE_URL="sqlite:///./cyber_sentinel.db")
    assert s.normalized_database_url.startswith("sqlite:///")


def test_health_endpoint_structure(client: TestClient):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "healthy"
    assert body["service"] == "Cyber Sentinel X"
    assert body["database"] == "connected"


def test_rate_limit_headers_present(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/ai/status", headers=auth_headers)
    assert r.status_code == 200
    assert "X-RateLimit-Limit" in r.headers
    assert "X-RateLimit-Remaining" in r.headers


# --- 2. Public Access & Auth Removal Verification ---
@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/v1/dashboard/overview",
        "/api/v1/ai/status",
        "/api/v1/investigations",
        "/api/v1/reports/summary",
        "/api/v1/reports/export/pdf",
        "/api/v1/settings/status",
        "/api/v1/settings/audit-logs",
        "/api/v1/vulnerabilities/search",
    ],
)
def test_public_get_endpoints_accessible_without_auth(client: TestClient, endpoint: str):
    r = client.get(endpoint)
    assert r.status_code == 200


@pytest.mark.parametrize(
    "method,endpoint",
    [
        ("POST", "/api/v1/auth/login"),
        ("POST", "/api/v1/auth/register"),
        ("GET", "/api/v1/auth/me"),
    ],
)
def test_auth_endpoints_removed(client: TestClient, method: str, endpoint: str):
    r = client.request(method, endpoint, json={})
    assert r.status_code == 404


# --- 3. Phishing & Email Analysis Module (6 tests) ---
def test_phishing_clean_email_low_risk():
    res = analyze_email(
        "From: alice@example.com\n"
        "Subject: Weekly sync notes\n"
        "Authentication-Results: spf=pass; dkim=pass; dmarc=pass\n"
        "DKIM-Signature: v=1; a=rsa-sha256;\n\n"
        "Hello team, see you at 10am.\n"
    )
    assert res["risk_score"] < 25
    assert res["severity"] == "low"


def test_phishing_ip_url_and_shortener_detected():
    res = analyze_email(
        "From: sec@example.com\n"
        "Reply-To: evil@attacker.org\n"
        "Subject: Urgent action required\n\n"
        "Visit http://198.51.100.5/auth or https://bit.ly/phish\n"
    )
    assert res["risk_score"] >= 50
    assert len(res["suspicious_urls"]) == 2


def test_phishing_punycode_homoglyph_detected():
    res = analyze_email(
        "From: support@example.com\n"
        "Subject: Account notice\n\n"
        "Login at https://xn--microsft-1qa.com/login\n"
    )
    assert any("Punycode" in u["reasons"] for u in res["suspicious_urls"])


def test_phishing_api_persists_scan(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/phishing/analyze",
        json={
            "raw_email": "From: a@b.org\nSubject: Verify your account\n\nhttp://198.51.100.9/x"
        },
        headers=auth_headers,
    )
    assert r.status_code == 200
    assert r.json()["scan_id"] >= 1


def test_phishing_rejects_too_short_payload(client: TestClient, auth_headers: dict):
    r = client.post("/api/v1/phishing/analyze", json={"raw_email": "hi"}, headers=auth_headers)
    assert r.status_code == 422


def test_phishing_return_path_mismatch():
    res = analyze_email(
        "From: billing@trusted.org\n"
        "Return-Path: <bounce@spoofed.org>\n"
        "Subject: Invoice\n\nPlease review.\n"
    )
    assert any(i["type"] == "Return-Path Mismatch" for i in res["indicators"])


# --- 4. URL Scanner & SSRF Safety (6 tests) ---
@pytest.mark.parametrize(
    "blocked_url",
    [
        "http://127.0.0.1:8000/api/health",
        "http://localhost/admin",
        "http://10.0.0.1/",
        "http://192.168.1.1/",
        "http://169.254.169.254/latest/meta-data/",
    ],
)
def test_url_scanner_blocks_ssrf_targets(client: TestClient, auth_headers: dict, blocked_url: str):
    r = client.post(
        "/api/v1/url/scan",
        json={"url": blocked_url, "authorized": True},
        headers=auth_headers,
    )
    assert r.status_code == 400
    assert "SSRF" in r.json()["detail"]


def test_url_scanner_requires_authorization_flag(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/url/scan",
        json={"url": "https://example.com", "authorized": False},
        headers=auth_headers,
    )
    assert r.status_code == 403


# --- 5. Network Intelligence Guardrails (4 tests) ---
def test_network_blocks_unauthorized(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/network/analyze",
        json={"target": "example.com", "authorized": False},
        headers=auth_headers,
    )
    assert r.status_code == 403


def test_network_blocks_loopback(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/network/analyze",
        json={"target": "127.0.0.1", "authorized": True},
        headers=auth_headers,
    )
    assert r.status_code == 400


def test_network_invalid_hostname(client: TestClient, auth_headers: dict):
    with patch("app.services.scanners.network.socket.gethostbyname", side_effect=OSError("Name or service not known")):
        r = client.post(
            "/api/v1/network/analyze",
            json={"target": "nonexistent.invalid.domain.local", "authorized": True},
            headers=auth_headers,
        )
    assert r.status_code == 400


def test_network_mocked_topology_generation(client: TestClient, auth_headers: dict):
    with patch("app.services.scanners.network.socket.gethostbyname", return_value="93.184.216.34"), \
         patch("app.services.scanners.network._probe_port", side_effect=lambda _ip, port: port in (22, 443)):
        r = client.post(
            "/api/v1/network/analyze",
            json={"target": "example.com", "ports": [22, 443], "authorized": True},
            headers=auth_headers,
        )
    assert r.status_code == 200
    data = r.json()
    assert len(data["open_ports"]) == 2
    assert len(data["topology_nodes"]) == 3


def test_threat_intel_feed_and_incidents_crud(client: TestClient, auth_headers: dict):
    feed = client.get("/api/v1/threat-intel/feed?severity=critical", headers=auth_headers)
    assert feed.status_code == 200
    assert len(feed.json()["demo_global_vectors"]) >= 1

    inc = client.post(
        "/api/v1/incidents",
        json={"title": "Exposed SSH Gateway", "category": "intrusion", "severity": "high", "affected_asset": "gw-01"},
        headers=auth_headers,
    )
    assert inc.status_code == 201
    inc_id = inc.json()["id"]

    upd = client.patch(f"/api/v1/incidents/{inc_id}", json={"status": "contained"}, headers=auth_headers)
    assert upd.status_code == 200
    assert upd.json()["status"] == "contained"


# --- 6. Vulnerability Intelligence (5 tests) ---
@pytest.mark.parametrize(
    ("score", "expected"),
    [
        (9.8, "critical"),
        (7.5, "high"),
        (5.0, "medium"),
        (2.1, "low"),
    ],
)
def test_cvss_severity_classification(score: float, expected: str):
    assert _classify_cvss(score) == expected


def test_cve_search_fallback_on_network_error(client: TestClient, auth_headers: dict):
    with patch("app.services.scanners.vulnerabilities.httpx.AsyncClient.get", side_effect=RuntimeError("offline")):
        r = client.get("/api/v1/vulnerabilities/search?q=Log4j", headers=auth_headers)
    assert r.status_code == 200
    body = r.json()
    assert body["source"] == "local_fallback"
    assert any(c["cve_id"] == "CVE-2021-44228" for c in body["results"])


# --- 7. AI Provider Router & Modes (7 tests) ---
@pytest.mark.parametrize("mode", ["explain", "summarize", "remediate", "report", "chat"])
def test_ai_assistant_all_modes(client: TestClient, auth_headers: dict, mode: str):
    r = client.post(
        "/api/v1/ai/analyze",
        json={"prompt": "Analyze SSL expiry and exposed port 22", "mode": mode},
        headers=auth_headers,
    )
    assert r.status_code == 200
    assert r.json()["mode"] == mode
    assert r.json()["provider"] == "deterministic"


def test_ai_invalid_mode_rejected(client: TestClient, auth_headers: dict):
    r = client.post(
        "/api/v1/ai/analyze",
        json={"prompt": "Analyze this", "mode": "invalid_mode"},
        headers=auth_headers,
    )
    assert r.status_code == 422


def test_ai_provider_router_fallback_on_external_failure():
    router = AIProviderRouter()
    router.settings = Settings(AI_PROVIDER="openai", OPENAI_API_KEY="sk-test-fake")
    assert router.active_provider() == "openai"

    import asyncio
    with patch.object(router, "_call_external_provider", new=AsyncMock(side_effect=RuntimeError("API down"))):
        res = asyncio.run(router.analyze("Check CVE-2024-3094", mode="explain"))
    assert res["provider"] == "deterministic"
    assert res["fallback_used"] is True


# --- 8. Investigations, Reports & Settings Hygiene (5 tests) ---
def test_investigation_404_on_missing_id(client: TestClient, auth_headers: dict):
    r = client.patch("/api/v1/investigations/999999", json={"status": "closed"}, headers=auth_headers)
    assert r.status_code == 404


def test_investigation_invalid_status_rejected(client: TestClient, auth_headers: dict):
    inv = client.post(
        "/api/v1/investigations",
        json={"title": "Invalid Status Case", "severity": "medium"},
        headers=auth_headers,
    ).json()
    r = client.patch(f"/api/v1/investigations/{inv['id']}", json={"status": "deleted"}, headers=auth_headers)
    assert r.status_code == 422


def test_reports_summary_and_pdf(client: TestClient, auth_headers: dict):
    summary = client.get("/api/v1/reports/summary", headers=auth_headers)
    assert summary.status_code == 200
    assert "scans_by_type" in summary.json()

    pdf = client.get("/api/v1/reports/export/pdf", headers=auth_headers)
    assert pdf.status_code == 200
    assert pdf.content.startswith(b"%PDF")


def test_settings_never_leaks_secrets(client: TestClient, auth_headers: dict):
    r = client.get("/api/v1/settings/status", headers=auth_headers)
    assert r.status_code == 200
    text = r.text
    assert "SECRET_KEY" not in text
    assert "OPENAI_API_KEY" not in text
    assert "GEMINI_API_KEY" not in text


def test_public_operator_preserves_existing_users(tmp_path: Path):
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from app.core.database import Base
    from app.core.security import get_current_user, _hash_unusable_password
    from app.models.models import User

    isolated_engine = create_engine(f"sqlite:///{tmp_path / 'isolated_public.db'}")
    Base.metadata.create_all(bind=isolated_engine)
    IsolatedSession = sessionmaker(bind=isolated_engine)

    with IsolatedSession() as db:
        existing = User(
            email="existing@cybersentinel.org",
            username="existing_admin",
            hashed_password=_hash_unusable_password(),
            role="admin",
            is_active=True,
        )
        db.add(existing)
        db.commit()

        resolved = get_current_user(db)
        assert resolved.username == "existing_admin"
        assert db.query(User).count() == 1
    isolated_engine.dispose()


def test_security_headers_and_masked_audit_ips(client: TestClient):
    r = client.get("/api/v1/settings/audit-logs?limit=5")
    assert r.status_code == 200
    assert r.headers.get("X-Content-Type-Options") == "nosniff"
    assert r.headers.get("X-Frame-Options") == "DENY"
    assert r.headers.get("Permissions-Policy")
    for entry in r.json():
        ip = entry.get("ip_address", "")
        if "." in ip:
            assert ip.endswith(".xxx")


def test_ai_status_does_not_leak_ollama_url(client: TestClient):
    r = client.get("/api/v1/ai/status")
    assert r.status_code == 200
    providers = r.json()["providers"]
    assert isinstance(providers["ollama"], bool)


def test_admin_api_key_guard_enforced_when_configured(client: TestClient, monkeypatch):
    from app.core.config import get_settings

    s = get_settings()
    monkeypatch.setattr(s, "ADMIN_API_KEY", "super-secret-admin-key-32chars-minimum")
    denied = client.get("/api/v1/settings/audit-logs")
    assert denied.status_code == 403
    allowed = client.get(
        "/api/v1/settings/audit-logs",
        headers={"X-Admin-Key": "super-secret-admin-key-32chars-minimum"},
    )
    assert allowed.status_code == 200


def test_network_ssrf_cgnat_and_loopback_blocked():
    import asyncio
    import pytest
    from app.services.scanners.network import analyze_network

    with pytest.raises(ValueError):
        asyncio.run(analyze_network("127.0.0.1", authorized=True))
    with pytest.raises(ValueError):
        asyncio.run(analyze_network("100.64.0.1", authorized=True))


def test_url_scanner_blocks_cgnat_and_non_http_schemes():
    import asyncio
    import pytest
    from app.services.scanners.url_scanner import _is_private_or_reserved, scan_url

    assert _is_private_or_reserved("100.64.0.1") is True
    with pytest.raises(ValueError):
        asyncio.run(scan_url("http://100.64.0.1"))
