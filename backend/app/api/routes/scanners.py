"""Routes for Phishing, URL, Network, and Vulnerability Intelligence modules."""

import json
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import ScanRecord, User
from app.schemas.schemas import NetworkAnalyzeRequest, PhishingAnalyzeRequest, UrlScanRequest
from app.services.ai.provider import AIProviderRouter
from app.services.audit import record_audit_event
from app.services.scanners.network import analyze_network
from app.services.scanners.phishing import analyze_email
from app.services.scanners.url_scanner import scan_url
from app.services.scanners.vulnerabilities import search_cves

router = APIRouter(tags=["Security Modules"])


def _persist_scan(
    db: Session,
    scan_type: str,
    target: str,
    risk_score: int,
    severity: str,
    summary: str,
    findings: dict,
    ai_analysis: str,
    actor: str,
    ip_address: str,
) -> ScanRecord:
    record = ScanRecord(
        scan_type=scan_type,
        target=target[:500],
        risk_score=risk_score,
        severity=severity,
        summary=summary,
        findings_json=json.dumps(findings),
        ai_analysis=ai_analysis,
        created_by=actor,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    record_audit_event(
        db,
        actor=actor,
        action=f"scan.{scan_type}",
        resource_type="scan_record",
        resource_id=str(record.id),
        details=f"Target={target[:120]} | Risk={risk_score} ({severity})",
        ip_address=ip_address,
    )
    return record


@router.post("/phishing/analyze")
async def analyze_phishing_email(
    payload: PhishingAnalyzeRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze raw email headers, SPF/DKIM/DMARC, URLs, and phishing indicators."""
    result = analyze_email(payload.raw_email, payload.sender_domain_override)
    ai_res = await AIProviderRouter().analyze(
        prompt=f"Analyze phishing email indicators for {result['target']}",
        mode="explain",
        context=result,
    )
    ip_addr = request.client.host if request.client else ""
    record = _persist_scan(
        db,
        scan_type="phishing",
        target=result["target"],
        risk_score=result["risk_score"],
        severity=result["severity"],
        summary=result["summary"],
        findings=result,
        ai_analysis=ai_res["analysis"],
        actor=current_user.username,
        ip_address=ip_addr,
    )
    return {"scan_id": record.id, **result, "ai_analysis": ai_res["analysis"], "ai_provider": ai_res["provider"]}


@router.post("/url/scan")
async def scan_target_url(
    payload: UrlScanRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Inspect URL reputation, DNS records, SSL/TLS certificate, redirects, and security headers."""
    if not payload.authorized:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Authorization confirmation is required before scanning.",
        )
    try:
        result = await scan_url(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    ai_res = await AIProviderRouter().analyze(
        prompt=f"Assess URL & TLS security posture for {result['hostname']}",
        mode="explain",
        context={"risk_score": result["risk_score"], "severity": result["severity"], "findings": result["findings"]},
    )
    ip_addr = request.client.host if request.client else ""
    record = _persist_scan(
        db,
        scan_type="url",
        target=result["target"],
        risk_score=result["risk_score"],
        severity=result["severity"],
        summary=result["summary"],
        findings=result,
        ai_analysis=ai_res["analysis"],
        actor=current_user.username,
        ip_address=ip_addr,
    )
    return {"scan_id": record.id, **result, "ai_analysis": ai_res["analysis"], "ai_provider": ai_res["provider"]}


@router.post("/network/analyze")
async def analyze_network_target(
    payload: NetworkAnalyzeRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Perform authorized network intelligence, port exposure, and topology analysis."""
    try:
        result = await analyze_network(payload.target, payload.ports, payload.authorized)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc)) from exc
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target could not be resolved or is restricted by security policy.",
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Network analysis failed for the requested target.",
        )

    ai_res = await AIProviderRouter().analyze(
        prompt=f"Evaluate network port exposure for {result['target']}",
        mode="remediate",
        context={"risk_score": result["risk_score"], "severity": result["severity"], "open_ports": result["open_ports"]},
    )
    ip_addr = request.client.host if request.client else ""
    record = _persist_scan(
        db,
        scan_type="network",
        target=result["target"],
        risk_score=result["risk_score"],
        severity=result["severity"],
        summary=result["summary"],
        findings=result,
        ai_analysis=ai_res["analysis"],
        actor=current_user.username,
        ip_address=ip_addr,
    )
    return {"scan_id": record.id, **result, "ai_analysis": ai_res["analysis"], "ai_provider": ai_res["provider"]}


@router.get("/vulnerabilities/search")
async def search_vulnerabilities(
    q: str = Query(default="OpenSSH", max_length=100),
    limit: int = Query(default=10, ge=1, le=20),
    _current_user: User = Depends(get_current_user),
):
    """Search CVE vulnerability intelligence via NVD API v2 with local fallback."""
    return await search_cves(q, limit)
