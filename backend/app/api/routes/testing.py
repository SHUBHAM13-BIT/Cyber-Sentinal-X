"""Live Testing & System Health Center API routes."""

import threading
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.models import TestCaseResult, TestRun, User
from app.services.audit import record_audit_event
from app.services.testing.dataset_tester import run_module_routed_dataset_testing
from app.services.testing.runner import ALL_CATEGORIES, ALL_MODULES, run_real_test_suites

router = APIRouter(prefix="/testing", tags=["Testing & System Health"])
_TEST_RUN_LOCK = threading.Lock()


@router.get("/dashboard")
def get_testing_dashboard(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Return real test execution statistics, category breakdowns, module health, and run history."""
    runs = db.query(TestRun).order_by(TestRun.started_at.desc()).limit(20).all()
    latest = runs[0] if runs else None

    if not latest:
        return {
            "overall": {
                "total_tests": 0,
                "passed": 0,
                "failed": 0,
                "skipped": 0,
                "running": 0,
                "pass_percentage": 0.0,
                "last_execution": None,
                "system_health": "NOT TESTED",
                "framework": "pytest + vitest",
                "environment": "N/A",
            },
            "categories": [{"name": c, "total": 0, "passed": 0, "failed": 0, "skipped": 0} for c in ALL_CATEGORIES],
            "modules": [{"module": m, "status": "Not Tested", "passed": 0, "failed": 0, "skipped": 0} for m in ALL_MODULES],
            "runs": [],
            "latest_results": [],
        }

    results = (
        db.query(TestCaseResult)
        .filter(TestCaseResult.test_run_id == latest.id)
        .order_by(TestCaseResult.id.asc())
        .all()
    )

    cat_map = {c: {"name": c, "total": 0, "passed": 0, "failed": 0, "skipped": 0} for c in ALL_CATEGORIES}
    mod_map = {m: {"module": m, "status": "Not Tested", "passed": 0, "failed": 0, "skipped": 0} for m in ALL_MODULES}

    for r in results:
        if r.category not in cat_map:
            cat_map[r.category] = {"name": r.category, "total": 0, "passed": 0, "failed": 0, "skipped": 0}
        cat_map[r.category]["total"] += 1
        if r.status == "PASSED":
            cat_map[r.category]["passed"] += 1
        elif r.status == "FAILED":
            cat_map[r.category]["failed"] += 1
        else:
            cat_map[r.category]["skipped"] += 1

        if r.module not in mod_map:
            mod_map[r.module] = {"module": r.module, "status": "Not Tested", "passed": 0, "failed": 0, "skipped": 0}
        if r.status == "PASSED":
            mod_map[r.module]["passed"] += 1
        elif r.status == "FAILED":
            mod_map[r.module]["failed"] += 1
        else:
            mod_map[r.module]["skipped"] += 1

    for m_info in mod_map.values():
        if m_info["failed"] > 0:
            m_info["status"] = "Failed"
        elif m_info["passed"] > 0:
            m_info["status"] = "Verified"

    pass_pct = round((latest.passed / max(1, latest.total_tests)) * 100, 1)
    health = "HEALTHY" if latest.failed == 0 and latest.passed > 0 else ("DEGRADED" if latest.failed > 0 else "NOT TESTED")

    return {
        "overall": {
            "total_tests": latest.total_tests,
            "passed": latest.passed,
            "failed": latest.failed,
            "skipped": latest.skipped,
            "running": sum(1 for r in runs if r.status == "running"),
            "pass_percentage": pass_pct,
            "last_execution": latest.finished_at.isoformat() if latest.finished_at else None,
            "system_health": health,
            "framework": latest.framework,
            "environment": latest.environment,
        },
        "categories": list(cat_map.values()),
        "modules": list(mod_map.values()),
        "runs": [
            {
                "id": run.id,
                "run_uid": run.run_uid,
                "framework": run.framework,
                "environment": run.environment,
                "status": run.status,
                "total_tests": run.total_tests,
                "passed": run.passed,
                "failed": run.failed,
                "skipped": run.skipped,
                "duration_ms": run.duration_ms,
                "triggered_by": run.triggered_by,
                "started_at": run.started_at.isoformat() if run.started_at else None,
            }
            for run in runs
        ],
        "latest_results": [
            {
                "id": res.id,
                "test_id": res.test_id,
                "test_name": res.test_name,
                "module": res.module,
                "category": res.category,
                "status": res.status,
                "duration_ms": res.duration_ms,
                "expected_result": res.expected_result,
                "actual_result": res.actual_result,
                "error_details": res.error_details,
                "logs": res.logs,
                "environment": res.environment,
                "executed_at": res.executed_at.isoformat() if res.executed_at else None,
            }
            for res in results
        ],
    }


@router.get("/runs/{run_id}/results")
def get_run_results(
    run_id: int,
    module: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    """Inspect historical test run results with optional module and status filters."""
    run = db.query(TestRun).filter(TestRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test run not found")

    q = db.query(TestCaseResult).filter(TestCaseResult.test_run_id == run_id)
    if module:
        q = q.filter(TestCaseResult.module == module)
    if status_filter:
        q = q.filter(TestCaseResult.status == status_filter.upper())

    items = q.order_by(TestCaseResult.id.asc()).all()
    return {
        "run_uid": run.run_uid,
        "summary_logs": run.summary_logs,
        "results": [
            {
                "id": res.id,
                "test_id": res.test_id,
                "test_name": res.test_name,
                "module": res.module,
                "category": res.category,
                "status": res.status,
                "duration_ms": res.duration_ms,
                "expected_result": res.expected_result,
                "actual_result": res.actual_result,
                "error_details": res.error_details,
                "logs": res.logs,
                "environment": res.environment,
                "executed_at": res.executed_at.isoformat() if res.executed_at else None,
            }
            for res in items
        ],
    }


@router.post("/run")
def trigger_real_tests(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    """Trigger real pytest + vitest execution and persist all actual results."""
    if not _TEST_RUN_LOCK.acquire(blocking=False):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A test suite execution is already in progress. Please retry shortly.",
        )
    try:
        run = run_real_test_suites(db, triggered_by=current_user.username)
    finally:
        _TEST_RUN_LOCK.release()
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="testing.run",
        resource_type="test_run",
        resource_id=run.run_uid,
        details=f"Total={run.total_tests} | Passed={run.passed} | Failed={run.failed}",
        ip_address=ip_addr,
    )
    return {
        "id": run.id,
        "run_uid": run.run_uid,
        "status": run.status,
        "total_tests": run.total_tests,
        "passed": run.passed,
        "failed": run.failed,
        "skipped": run.skipped,
        "duration_ms": run.duration_ms,
    }


@router.post("/dataset-eval")
def run_dataset_based_testing(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("admin")),
):
    """Execute Workstream C: route all 1,000 validated dataset records through their target modules."""
    res = run_module_routed_dataset_testing(db)
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="testing.dataset_eval",
        resource_type="case_evaluation_run",
        resource_id=res["run_uid"],
        details=f"Tested={res['total_tested']} | Correct={res['correct_predictions']} | Incorrect={res['incorrect_predictions']}",
        ip_address=ip_addr,
    )
    return res
