"""Real automated test runner & JUnit/JSON result collector (zero fabricated results)."""

import json
import os
import platform
import shutil
import subprocess
import sys
import tempfile
import uuid
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Tuple

from sqlalchemy.orm import Session

from app.models.models import TestCaseResult, TestRun

PROJECT_ROOT = Path(__file__).resolve().parents[4]
BACKEND_DIR = PROJECT_ROOT / "backend"
FRONTEND_DIR = PROJECT_ROOT / "frontend"

ALL_CATEGORIES = [
    "Frontend component tests",
    "Backend API tests",
    "Database integration tests",
    "Authentication tests",
    "Authorization tests",
    "Cybersecurity module tests",
    "AI assistant tests",
    "RAG retrieval tests",
    "ML model evaluation tests",
    "External API integration tests",
    "3D rendering and interaction tests",
    "Performance tests",
    "Responsive UI tests",
    "End-to-end application tests",
    "Security tests",
]

ALL_MODULES = [
    "SOC Dashboard",
    "Threat Intelligence",
    "Phishing Analysis",
    "URL Scanner",
    "Network Intelligence",
    "Vulnerability Intelligence",
    "AI Assistant",
    "RAG Engine",
    "ML Pipeline",
    "Investigations & Incidents",
    "Reports & PDF",
    "Auth & Security",
    "3D Visualization",
]


def _classify_test(name: str) -> Tuple[str, str]:
    """Map a real pytest/vitest test name to its Module and Test Category."""
    n = name.lower()
    if "phish" in n:
        return "Phishing Analysis", "Cybersecurity module tests"
    if "ssrf" in n or "url" in n:
        return "URL Scanner", "Security tests" if "ssrf" in n else "Cybersecurity module tests"
    if "network" in n or "topology" in n:
        return "Network Intelligence", "Cybersecurity module tests"
    if "vuln" in n or "cve" in n or "cvss" in n:
        return "Vulnerability Intelligence", "External API integration tests"
    if "rag" in n or "knowledge_1050" in n or "ingest" in n:
        return "RAG Engine", "RAG retrieval tests"
    if "ml_" in n or "predict" in n or "train" in n:
        return "ML Pipeline", "ML model evaluation tests"
    if "ai_" in n:
        return "AI Assistant", "AI assistant tests"
    if "auth" in n or "jwt" in n or "register" in n or "login" in n or "password" in n:
        return "Auth & Security", "Authorization tests" if "protected" in n or "role" in n else "Authentication tests"
    if "investigation" in n or "incident" in n or "threat_intel" in n:
        return "Investigations & Incidents", "Database integration tests"
    if "report" in n or "pdf" in n:
        return "Reports & PDF", "Backend API tests"
    if "dashboard" in n or "health" in n or "settings" in n or "rate_limit" in n:
        return "SOC Dashboard", "Security tests" if "secret" in n or "rate_limit" in n else "Backend API tests"
    return "Auth & Security", "Backend API tests"


def run_real_test_suites(db: Session, triggered_by: str = "analyst") -> TestRun:
    """Execute actual pytest and vitest suites, parse real outputs, and persist to DB."""
    run_uid = f"RUN-{uuid.uuid4().hex[:10].upper()}"
    env_desc = f"Python {platform.python_version()} | {platform.system()}"
    started_at = datetime.now(timezone.utc)

    test_run = TestRun(
        run_uid=run_uid,
        framework="pytest + vitest",
        environment=env_desc,
        status="running",
        triggered_by=triggered_by,
        started_at=started_at,
    )
    db.add(test_run)
    db.commit()
    db.refresh(test_run)

    collected_cases: List[Dict[str, Any]] = []
    logs_parts: List[str] = []

    # 1. Run Pytest with JUnit XML output (excluding test_testing_center to prevent recursion)
    with tempfile.NamedTemporaryFile(suffix=".xml", delete=False) as tmp_xml:
        xml_path = Path(tmp_xml.name)

    try:
        pytest_exe = sys.executable
        cmd = [
            pytest_exe,
            "-m",
            "pytest",
            str(BACKEND_DIR / "tests"),
            "--ignore=" + str(BACKEND_DIR / "tests" / "test_testing_center.py"),
            f"--junitxml={xml_path}",
            "-q",
        ]
        test_env = os.environ.copy()
        test_env["APP_ENV"] = "development"
        test_env["AI_PROVIDER"] = "deterministic"
        test_env["SECRET_KEY"] = "test-suite-local-verification-secret-key-64chars-minimum"
        test_env["CORS_ORIGINS"] = "http://localhost:5173"
        proc = subprocess.run(cmd, cwd=str(PROJECT_ROOT), env=test_env, capture_output=True, text=True, timeout=180)
        logs_parts.append(f"[PYTEST EXIT={proc.returncode}]\n{proc.stdout}\n{proc.stderr}")

        if xml_path.exists():
            tree = ET.parse(xml_path)
            root = tree.getroot()
            for tc in root.iter("testcase"):
                t_name = tc.attrib.get("name", "unknown")
                cls_name = tc.attrib.get("classname", "")
                dur_ms = int(float(tc.attrib.get("time", "0")) * 1000)
                failure = tc.find("failure")
                error = tc.find("error")
                skipped = tc.find("skipped")

                if failure is not None or error is not None:
                    node = failure if failure is not None else error
                    status_str = "FAILED"
                    err_msg = (node.attrib.get("message", "") + "\n" + (node.text or "")).strip()
                    actual = "Test assertion or runtime error"
                elif skipped is not None:
                    status_str = "SKIPPED"
                    err_msg = skipped.attrib.get("message", "Skipped")
                    actual = "Skipped"
                else:
                    status_str = "PASSED"
                    err_msg = ""
                    actual = "All assertions passed"

                module, category = _classify_test(t_name)
                collected_cases.append({
                    "test_id": f"PY-{len(collected_cases) + 1:04d}",
                    "test_name": f"{cls_name}.{t_name}" if cls_name else t_name,
                    "module": module,
                    "category": category,
                    "status": status_str,
                    "duration_ms": dur_ms,
                    "expected_result": "Assertions pass with expected HTTP/domain output",
                    "actual_result": actual,
                    "error_details": err_msg[:4000],
                    "logs": f"Executed via pytest ({t_name}) in {dur_ms}ms",
                    "environment": env_desc,
                })
    finally:
        if xml_path.exists():
            xml_path.unlink(missing_ok=True)

    # 2. Run Vitest JSON reporter if frontend dependencies and npx are installed
    if (FRONTEND_DIR / "package.json").exists() and (FRONTEND_DIR / "node_modules").exists() and shutil.which("npx"):
        try:
            if os.name == "nt":
                vproc = subprocess.run(
                    "npx vitest run --reporter=json",
                    cwd=str(FRONTEND_DIR),
                    capture_output=True,
                    text=True,
                    timeout=90,
                    shell=True,
                )
            else:
                vproc = subprocess.run(
                    ["npx", "vitest", "run", "--reporter=json"],
                    cwd=str(FRONTEND_DIR),
                    capture_output=True,
                    text=True,
                    timeout=90,
                )
            logs_parts.append(f"[VITEST EXIT={vproc.returncode}]")
            # Parse JSON line from vitest output
            for line in vproc.stdout.splitlines():
                line_s = line.strip()
                if line_s.startswith("{") and '"testResults"' in line_s:
                    vdata = json.loads(line_s)
                    for suite in vdata.get("testResults", []):
                        for ar in suite.get("assertionResults", []):
                            st = ar.get("status", "failed").upper()
                            mapped = "PASSED" if st == "PASSED" else ("SKIPPED" if st in ("SKIPPED", "PENDING") else "FAILED")
                            dur = int(ar.get("duration") or 0)
                            collected_cases.append({
                                "test_id": f"FE-{len(collected_cases) + 1:04d}",
                                "test_name": ar.get("fullName") or ar.get("title", "frontend_test"),
                                "module": "3D Visualization" if "3d" in (ar.get("title", "").lower()) else "SOC Dashboard",
                                "category": "Frontend component tests",
                                "status": mapped,
                                "duration_ms": dur,
                                "expected_result": "Component renders and passes DOM assertions",
                                "actual_result": "Rendered cleanly" if mapped == "PASSED" else "Failed",
                                "error_details": "\n".join(ar.get("failureMessages", []))[:4000],
                                "logs": f"Executed via Vitest in {dur}ms",
                                "environment": f"Node/Vitest | {platform.system()}",
                            })
                    break
        except Exception as exc:
            logs_parts.append(f"[VITEST ERROR] {exc}")

    # Persist all real results
    passed_cnt = sum(1 for c in collected_cases if c["status"] == "PASSED")
    failed_cnt = sum(1 for c in collected_cases if c["status"] == "FAILED")
    skipped_cnt = sum(1 for c in collected_cases if c["status"] == "SKIPPED")
    finished_at = datetime.now(timezone.utc)
    total_dur = int((finished_at - started_at).total_seconds() * 1000)

    for item in collected_cases:
        db.add(TestCaseResult(test_run_id=test_run.id, **item))

    test_run.total_tests = len(collected_cases)
    test_run.passed = passed_cnt
    test_run.failed = failed_cnt
    test_run.skipped = skipped_cnt
    test_run.duration_ms = total_dur
    test_run.status = "completed" if failed_cnt == 0 and len(collected_cases) > 0 else "failed"
    test_run.summary_logs = "\n\n".join(logs_parts)[:15000]
    test_run.finished_at = finished_at

    db.commit()
    db.refresh(test_run)
    return test_run
