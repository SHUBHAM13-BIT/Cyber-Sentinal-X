"""Authorized Network Security Intelligence & Port Exposure Analyzer."""

import ipaddress
import socket
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import get_settings

DEFAULT_PORTS = [22, 25, 53, 80, 443, 445, 3306, 3389, 5432, 6379, 8080, 8443]
SERVICE_MAP = {
    21: ("FTP", "high"),
    22: ("SSH", "medium"),
    23: ("Telnet", "critical"),
    25: ("SMTP", "medium"),
    53: ("DNS", "low"),
    80: ("HTTP", "low"),
    443: ("HTTPS", "low"),
    445: ("SMB", "critical"),
    3306: ("MySQL", "high"),
    3389: ("RDP", "critical"),
    5432: ("PostgreSQL", "high"),
    6379: ("Redis", "critical"),
    8080: ("HTTP-Alt", "medium"),
    8443: ("HTTPS-Alt", "low"),
}


_CGNAT_NET = ipaddress.ip_network("100.64.0.0/10")


def _resolve_public_ip(target: str) -> str:
    """Resolve hostname via getaddrinfo and ensure ALL returned IPs are public/routable."""
    infos = socket.getaddrinfo(target, None)
    if not infos:
        raise ValueError("Target hostname could not be resolved.")
    chosen_ipv4 = None
    chosen_any = None
    for info in infos:
        ip_str = info[4][0].split("%")[0]
        ip_obj = ipaddress.ip_address(ip_str)
        mapped = getattr(ip_obj, "ipv4_mapped", None)
        check_ip = mapped or ip_obj
        if (
            check_ip.is_private
            or check_ip.is_loopback
            or check_ip.is_link_local
            or check_ip.is_multicast
            or check_ip.is_reserved
            or check_ip.is_unspecified
            or getattr(check_ip, "is_site_local", False)
            or (check_ip.version == 4 and check_ip in _CGNAT_NET)
        ):
            raise ValueError("Private, loopback, link-local, reserved, and multicast targets are restricted.")
        if check_ip.version == 4 and chosen_ipv4 is None:
            chosen_ipv4 = str(check_ip)
        elif chosen_any is None:
            chosen_any = str(ip_obj)
    return chosen_ipv4 or chosen_any or ""


def _probe_port(ip: str, port: int) -> bool:
    """Safely check if a single TCP port is open with a short timeout."""
    family = socket.AF_INET6 if ":" in ip else socket.AF_INET
    with socket.socket(family, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.6)
        return sock.connect_ex((ip, port)) == 0


async def analyze_network(
    target: str,
    ports: Optional[List[int]] = None,
    authorized: bool = False,
) -> Dict[str, Any]:
    """Perform safe, authorized network intelligence and bounded port exposure checks."""
    if not authorized:
        raise PermissionError("Explicit target authorization confirmation (authorized=true) is required.")

    clean_target = target.strip()
    resolved_ip = _resolve_public_ip(clean_target)
    ip_obj = ipaddress.ip_address(resolved_ip)

    check_ports = [p for p in (ports or DEFAULT_PORTS) if 1 <= p <= 65535][:25]
    open_ports: List[Dict[str, Any]] = []

    for port in check_ports:
        if _probe_port(resolved_ip, port):
            service_name, port_risk = SERVICE_MAP.get(port, ("Unknown", "medium"))
            open_ports.append({
                "port": port,
                "service": service_name,
                "risk": port_risk,
                "state": "open",
            })

    # Optional AbuseIPDB enrichment
    abuse_info: Dict[str, Any] = {"enabled": False}
    abuse_key = get_settings().ABUSEIPDB_API_KEY
    if abuse_key and not ip_obj.is_private:
        abuse_info["enabled"] = True
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    "https://api.abuseipdb.com/api/v2/check",
                    headers={"Key": abuse_key, "Accept": "application/json"},
                    params={"ipAddress": resolved_ip, "maxAgeInDays": "90"},
                )
                if resp.status_code == 200:
                    data = resp.json().get("data", {})
                    abuse_info["abuse_confidence_score"] = data.get("abuseConfidenceScore", 0)
                    abuse_info["country_code"] = data.get("countryCode")
                    abuse_info["isp"] = data.get("isp")
        except Exception:
            abuse_info["error"] = "AbuseIPDB enrichment unavailable"

    score = 0
    recommendations: List[str] = []
    for p in open_ports:
        if p["risk"] == "critical":
            score += 30
            recommendations.append(f"Restrict critical port {p['port']} ({p['service']}) behind VPN/firewall.")
        elif p["risk"] == "high":
            score += 20
            recommendations.append(f"Limit exposure of port {p['port']} ({p['service']}) to trusted subnets.")
        elif p["risk"] == "medium":
            score += 10
            recommendations.append(f"Harden port {p['port']} ({p['service']}) with key-auth/TLS & rate limiting.")

    if abuse_info.get("abuse_confidence_score", 0) > 25:
        score += 30
        recommendations.append("Target IP has elevated AbuseIPDB threat confidence; review firewall logs.")

    if not recommendations:
        recommendations.append("No high-risk ports exposed in the checked range; maintain least-privilege rules.")

    risk_score = min(100, score)
    severity = "critical" if risk_score >= 75 else "high" if risk_score >= 50 else "medium" if risk_score >= 25 else "low"

    topology_nodes = [{"id": "core", "label": f"{clean_target} ({resolved_ip})", "role": "core"}]
    for p in open_ports:
        topology_nodes.append({
            "id": f"port-{p['port']}",
            "label": f"{p['service']} :{p['port']}",
            "role": "risk" if p["risk"] in ("critical", "high") else "service",
            "port": p["port"],
        })

    return {
        "target": clean_target,
        "resolved_ip": resolved_ip,
        "ip_scope": "private" if ip_obj.is_private else "public",
        "risk_score": risk_score,
        "severity": severity,
        "ports_checked": check_ports,
        "open_ports": open_ports,
        "abuseipdb": abuse_info,
        "recommendations": recommendations,
        "topology_nodes": topology_nodes,
        "summary": f"Network analysis of {clean_target} ({resolved_ip}) found {len(open_ports)} open port(s); risk {risk_score}/100 ({severity}).",
    }
