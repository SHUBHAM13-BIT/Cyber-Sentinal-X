"""URL & Website Security Scanner (DNS, SSL/TLS, Redirects, Headers, Optional VT)."""

import ipaddress
import socket
import ssl
from datetime import datetime, timezone
from typing import Any, Dict, List
from urllib.parse import urlparse

import dns.resolver
import httpx

from app.core.config import get_settings

SECURITY_HEADERS = [
    "strict-transport-security",
    "content-security-policy",
    "x-frame-options",
    "x-content-type-options",
    "referrer-policy",
]


_CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


def _is_private_or_reserved(hostname: str) -> bool:
    """Fail-closed SSRF guard inspecting all IPv4/IPv6 addresses for a hostname."""
    try:
        infos = socket.getaddrinfo(hostname, None)
        if not infos:
            return True
        for info in infos:
            ip_str = info[4][0].split("%")[0]
            ip_obj = ipaddress.ip_address(ip_str)
            if getattr(ip_obj, "ipv4_mapped", None):
                ip_obj = ip_obj.ipv4_mapped
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
                or ip_obj.is_unspecified
                or getattr(ip_obj, "is_site_local", False)
                or (ip_obj.version == 4 and ip_obj in _CGNAT_NET)
            ):
                return True
        return False
    except Exception:
        return True


def _inspect_dns(hostname: str) -> Dict[str, List[str]]:
    records: Dict[str, List[str]] = {"A": [], "MX": [], "NS": [], "TXT": []}
    for rtype in records:
        try:
            ans = dns.resolver.resolve(hostname, rtype, lifetime=3.0)
            records[rtype] = [r.to_text() for r in ans][:10]
        except Exception:
            records[rtype] = []
    return records


def _inspect_ssl(hostname: str, port: int = 443) -> Dict[str, Any]:
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((hostname, port), timeout=4.0) as sock:
            with ctx.wrap_socket(sock, server_hostname=hostname) as ssock:
                cert = ssock.getpeercert()
                tls_version = ssock.version()
                not_after_str = cert.get("notAfter", "")
                days_remaining = None
                if not_after_str:
                    exp_dt = datetime.strptime(not_after_str, "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
                    days_remaining = (exp_dt - datetime.now(timezone.utc)).days
                subject = dict(x[0] for x in cert.get("subject", ()))
                issuer = dict(x[0] for x in cert.get("issuer", ()))
                return {
                    "valid": True,
                    "tls_version": tls_version,
                    "subject_cn": subject.get("commonName", ""),
                    "issuer_o": issuer.get("organizationName", issuer.get("commonName", "")),
                    "not_after": not_after_str,
                    "days_remaining": days_remaining,
                }
    except Exception:
        return {"valid": False, "error": "TLS handshake failed or timed out"}


async def scan_url(raw_url: str) -> Dict[str, Any]:
    """Perform safe, non-destructive URL, DNS, TLS, and HTTP security header inspection."""
    normalized = raw_url.strip()
    if not normalized.startswith(("http://", "https://")):
        normalized = f"https://{normalized}"

    parsed = urlparse(normalized)
    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise ValueError("Invalid URL: hostname could not be parsed.")

    if _is_private_or_reserved(hostname):
        raise ValueError("Target resolves to a private/loopback/reserved IP and is blocked for SSRF safety.")

    if parsed.port and parsed.port not in (80, 443):
        raise ValueError("Only standard HTTP (80) and HTTPS (443) ports are permitted.")

    dns_records = _inspect_dns(hostname)
    ssl_info = (
        _inspect_ssl(hostname, parsed.port or 443)
        if parsed.scheme == "https"
        else {"valid": False, "error": "Target uses HTTP (no TLS)"}
    )

    redirect_chain: List[Dict[str, Any]] = []
    present_headers: Dict[str, str] = {}
    missing_headers: List[str] = []
    http_status = None
    http_error = None

    try:
        current_url = normalized
        async with httpx.AsyncClient(follow_redirects=False, timeout=6.0) as client:
            for _ in range(5):
                hop_parsed = urlparse(current_url)
                hop_host = (hop_parsed.hostname or "").lower()
                if hop_parsed.scheme not in ("http", "https"):
                    raise ValueError("Redirect target scheme is not permitted; only HTTP/HTTPS allowed.")
                if hop_parsed.port and hop_parsed.port not in (80, 443):
                    raise ValueError("Redirect target port is not permitted; only ports 80 and 443 allowed.")
                if not hop_host or _is_private_or_reserved(hop_host):
                    raise ValueError("Redirect target resolves to a private/reserved IP and is blocked for SSRF safety.")
                resp = await client.get(current_url, headers={"User-Agent": "CyberSentinelX-Scanner/1.0"})
                redirect_chain.append({"url": str(resp.url), "status_code": resp.status_code})
                http_status = resp.status_code
                if resp.is_redirect and "location" in resp.headers:
                    current_url = str(resp.url.join(resp.headers["location"]))
                    continue
                lower_hdrs = {k.lower(): v for k, v in resp.headers.items()}
                for sec_h in SECURITY_HEADERS:
                    if sec_h in lower_hdrs:
                        present_headers[sec_h] = lower_hdrs[sec_h]
                    else:
                        missing_headers.append(sec_h)
                break
    except ValueError:
        raise
    except Exception:
        http_error = "HTTP inspection failed or timed out"
        missing_headers = list(SECURITY_HEADERS)

    # Risk scoring
    score = 0
    findings: List[str] = []
    if parsed.scheme != "https":
        score += 25
        findings.append("URL uses unencrypted HTTP instead of HTTPS.")
    if not ssl_info.get("valid"):
        score += 25
        findings.append("SSL/TLS certificate validation failed or unavailable.")
    elif ssl_info.get("days_remaining") is not None and ssl_info["days_remaining"] < 14:
        score += 15
        findings.append(f"SSL certificate expires soon ({ssl_info['days_remaining']} days).")
    if "xn--" in hostname:
        score += 25
        findings.append("Punycode (IDN) domain detected — possible homoglyph.")
    if len(missing_headers) >= 3:
        score += min(25, len(missing_headers) * 5)
        findings.append(f"Missing {len(missing_headers)} recommended HTTP security headers.")
    if len(redirect_chain) > 3:
        score += 10
        findings.append(f"Long redirect chain ({len(redirect_chain)} hops).")
    if not dns_records["A"]:
        score += 15
        findings.append("No DNS A records resolved for hostname.")

    # Optional VirusTotal enrichment
    vt_info: Dict[str, Any] = {"enabled": False}
    vt_key = get_settings().VIRUSTOTAL_API_KEY
    if vt_key:
        vt_info["enabled"] = True
        try:
            import base64
            url_id = base64.urlsafe_b64encode(normalized.encode()).decode().strip("=")
            async with httpx.AsyncClient(timeout=6.0) as client:
                vt_resp = await client.get(
                    f"https://www.virustotal.com/api/v3/urls/{url_id}",
                    headers={"x-apikey": vt_key},
                )
                if vt_resp.status_code == 200:
                    stats = vt_resp.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                    vt_info["stats"] = stats
                    malicious = stats.get("malicious", 0)
                    if malicious > 0:
                        score += min(40, malicious * 10)
                        findings.append(f"VirusTotal flagged by {malicious} engine(s).")
        except Exception:
            vt_info["error"] = "VirusTotal enrichment unavailable"

    risk_score = min(100, score)
    severity = "critical" if risk_score >= 75 else "high" if risk_score >= 50 else "medium" if risk_score >= 25 else "low"

    return {
        "target": normalized,
        "hostname": hostname,
        "risk_score": risk_score,
        "severity": severity,
        "http_status": http_status,
        "http_error": http_error,
        "dns": dns_records,
        "ssl": ssl_info,
        "redirect_chain": redirect_chain,
        "security_headers": {"present": present_headers, "missing": missing_headers},
        "virustotal": vt_info,
        "findings": findings,
        "summary": f"URL scan for {hostname} scored {risk_score}/100 ({severity}).",
    }
