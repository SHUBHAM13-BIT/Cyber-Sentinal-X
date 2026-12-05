"""Vulnerability Intelligence via NVD CVE API v2 with local fallback catalog."""

from typing import Any, Dict, List
import httpx

from app.core.config import get_settings

FALLBACK_CVES: List[Dict[str, Any]] = [
    {
        "cve_id": "CVE-2024-3094",
        "severity": "critical",
        "cvss_score": 10.0,
        "description": "Malicious backdoor discovered in XZ Utils (liblzma) 5.6.0 and 5.6.1 affecting SSH authentication.",
        "affected_software": "XZ Utils 5.6.0, 5.6.1",
        "remediation": "Downgrade XZ Utils to 5.4.x or upgrade to a verified clean distribution package immediately.",
    },
    {
        "cve_id": "CVE-2024-6387",
        "severity": "high",
        "cvss_score": 8.1,
        "description": "regreSSHion: Signal handler race condition in OpenSSH server (sshd) on glibc-based Linux systems.",
        "affected_software": "OpenSSH < 9.8p1",
        "remediation": "Upgrade OpenSSH to 9.8p1 or later and set LoginGraceTime 0 as temporary mitigation.",
    },
    {
        "cve_id": "CVE-2021-44228",
        "severity": "critical",
        "cvss_score": 10.0,
        "description": "Log4Shell: Apache Log4j2 JNDI features do not protect against attacker-controlled LDAP/JNDI endpoints.",
        "affected_software": "Apache Log4j 2.0-beta9 through 2.14.1",
        "remediation": "Upgrade to Log4j 2.17.1+ and remove JndiLookup class from classpath.",
    },
    {
        "cve_id": "CVE-2023-44487",
        "severity": "high",
        "cvss_score": 7.5,
        "description": "HTTP/2 Rapid Reset attack allowing denial of service via rapid stream cancellation.",
        "affected_software": "HTTP/2 servers, proxies, and load balancers",
        "remediation": "Apply vendor patches for nginx, Envoy, Go net/http, and enable stream reset rate limits.",
    },
    {
        "cve_id": "CVE-2024-21626",
        "severity": "high",
        "cvss_score": 8.6,
        "description": "runc container breakout via leaked file descriptors (/proc/self/fd).",
        "affected_software": "runc <= 1.1.11",
        "remediation": "Upgrade runc to >= 1.1.12 and update container runtime engines.",
    },
]


def _classify_cvss(score: float) -> str:
    if score >= 9.0:
        return "critical"
    if score >= 7.0:
        return "high"
    if score >= 4.0:
        return "medium"
    return "low"


async def search_cves(query: str, limit: int = 10) -> Dict[str, Any]:
    """Search CVEs from NVD API v2, with transparent fallback to local catalog if unavailable."""
    q = query.strip()
    headers = {"User-Agent": "CyberSentinelX/1.0"}
    nvd_key = get_settings().NVD_API_KEY
    if nvd_key:
        headers["apiKey"] = nvd_key

    params: Dict[str, Any] = {"resultsPerPage": min(limit, 20)}
    if q.upper().startswith("CVE-"):
        params["cveId"] = q.upper()
    elif q:
        params["keywordSearch"] = q

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(
                "https://services.nvd.nist.gov/rest/json/cves/2.0",
                params=params,
                headers=headers,
            )
            resp.raise_for_status()
            data = resp.json()
            items: List[Dict[str, Any]] = []
            for entry in data.get("vulnerabilities", [])[:limit]:
                cve = entry.get("cve", {})
                cve_id = cve.get("id", "UNKNOWN")
                descs = cve.get("descriptions", [])
                desc_en = next((d["value"] for d in descs if d.get("lang") == "en"), "")
                metrics = cve.get("metrics", {})
                cvss_score = 0.0
                for key in ("cvssMetricV31", "cvssMetricV30", "cvssMetricV2"):
                    if key in metrics and metrics[key]:
                        cvss_score = float(metrics[key][0].get("cvssData", {}).get("baseScore", 0.0))
                        break
                items.append({
                    "cve_id": cve_id,
                    "cvss_score": cvss_score,
                    "severity": _classify_cvss(cvss_score),
                    "description": desc_en,
                    "published": cve.get("published"),
                    "remediation": "Review vendor advisory and apply latest security patch.",
                })
            return {"source": "nvd_live", "query": q, "count": len(items), "results": items}
    except Exception:
        q_lower = q.lower()
        filtered = [
            c for c in FALLBACK_CVES
            if not q_lower
            or q_lower in c["cve_id"].lower()
            or q_lower in c["description"].lower()
            or q_lower in c["affected_software"].lower()
        ]
        return {
            "source": "local_fallback",
            "fallback_reason": "NVD API unavailable; served from local vulnerability dataset.",
            "query": q,
            "count": len(filtered),
            "results": filtered[:limit],
        }
