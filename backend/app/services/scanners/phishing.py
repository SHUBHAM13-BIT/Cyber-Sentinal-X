"""Phishing & Email Header/Authentication Analyzer (SPF, DKIM, DMARC, URLs)."""

import re
from email import policy
from email.parser import Parser
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import dns.resolver

URL_REGEX = re.compile(r"https?://[^\s<>\"'\)\]]+", re.IGNORECASE)
SHORTENER_DOMAINS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rb.gy"
}
URGENCY_KEYWORDS = [
    "verify your account", "suspended", "urgent action", "password expire",
    "unauthorized login", "confirm your identity", "wire transfer", "invoice attached",
    "click immediately", "security alert", "24 hours",
]


def _extract_domain(addr: str) -> str:
    match = re.search(r"@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})", addr or "")
    return match.group(1).lower() if match else ""


def _dns_txt_lookup(name: str) -> List[str]:
    try:
        answers = dns.resolver.resolve(name, "TXT", lifetime=3.0)
        return [b"".join(r.strings).decode("utf-8", errors="ignore") for r in answers]
    except Exception:
        return []


def analyze_email(raw_email: str, sender_domain_override: Optional[str] = None) -> Dict[str, Any]:
    """Analyze raw email headers, authentication records, URLs, and phishing indicators."""
    msg = Parser(policy=policy.default).parsestr(raw_email)

    from_hdr = str(msg.get("From", ""))
    reply_to = str(msg.get("Reply-To", ""))
    return_path = str(msg.get("Return-Path", ""))
    subject = str(msg.get("Subject", ""))
    auth_results = str(msg.get("Authentication-Results", ""))
    dkim_sig = str(msg.get("DKIM-Signature", ""))

    sender_domain = (sender_domain_override or _extract_domain(from_hdr)).strip().lower()
    reply_domain = _extract_domain(reply_to)
    return_domain = _extract_domain(return_path)

    # Extract body text
    body_parts: List[str] = []
    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            if ctype in ("text/plain", "text/html"):
                try:
                    body_parts.append(part.get_content())
                except Exception:
                    pass
    else:
        try:
            body_parts.append(msg.get_content())
        except Exception:
            body_parts.append(raw_email)
    body_text = "\n".join(str(p) for p in body_parts)

    # Authentication checks (header + live DNS)
    auth_lower = auth_results.lower()
    spf_header = "pass" if "spf=pass" in auth_lower else ("fail" if "spf=fail" in auth_lower or "spf=softfail" in auth_lower else "unknown")
    dkim_header = "pass" if "dkim=pass" in auth_lower else ("present" if dkim_sig else "missing")
    dmarc_header = "pass" if "dmarc=pass" in auth_lower else ("fail" if "dmarc=fail" in auth_lower else "unknown")

    dns_spf_records: List[str] = []
    dns_dmarc_records: List[str] = []
    if sender_domain and not sender_domain.endswith((".example", ".local", ".test", ".invalid")):
        dns_spf_records = [r for r in _dns_txt_lookup(sender_domain) if r.lower().startswith("v=spf1")]
        dns_dmarc_records = [r for r in _dns_txt_lookup(f"_dmarc.{sender_domain}") if r.lower().startswith("v=dmarc1")]

    # Extract URLs
    urls = list(dict.fromkeys(URL_REGEX.findall(body_text + "\n" + raw_email)))[:25]
    suspicious_urls: List[Dict[str, str]] = []
    for u in urls:
        parsed = urlparse(u)
        host = (parsed.hostname or "").lower()
        reasons: List[str] = []
        if re.match(r"^\d{1,3}(\.\d{1,3}){3}$", host):
            reasons.append("Raw IP address URL")
        if host in SHORTENER_DOMAINS:
            reasons.append("URL shortener obfuscates destination")
        if "xn--" in host:
            reasons.append("Punycode/IDN homoglyph domain")
        if parsed.scheme == "http":
            reasons.append("Unencrypted HTTP link")
        if sender_domain and host and sender_domain not in host:
            reasons.append(f"External domain ({host}) differs from sender ({sender_domain})")
        if reasons:
            suspicious_urls.append({"url": u, "host": host, "reasons": ", ".join(reasons)})

    # Phishing indicators & scoring
    indicators: List[Dict[str, str]] = []
    score = 0

    if reply_domain and sender_domain and reply_domain != sender_domain:
        score += 25
        indicators.append({"type": "Header Mismatch", "detail": f"Reply-To domain ({reply_domain}) != From domain ({sender_domain})", "severity": "high"})

    if return_domain and sender_domain and return_domain != sender_domain:
        score += 15
        indicators.append({"type": "Return-Path Mismatch", "detail": f"Return-Path ({return_domain}) != From ({sender_domain})", "severity": "medium"})

    if spf_header == "fail":
        score += 20
        indicators.append({"type": "SPF Failure", "detail": "Authentication-Results indicates SPF failure", "severity": "high"})
    elif sender_domain and not dns_spf_records:
        score += 10
        indicators.append({"type": "Missing DNS SPF", "detail": f"No SPF record found for {sender_domain}", "severity": "medium"})

    if dkim_header == "missing":
        score += 10
        indicators.append({"type": "Missing DKIM", "detail": "No DKIM-Signature header present", "severity": "medium"})

    if dmarc_header == "fail":
        score += 20
        indicators.append({"type": "DMARC Failure", "detail": "Authentication-Results indicates DMARC failure", "severity": "high"})
    elif sender_domain and not dns_dmarc_records:
        score += 10
        indicators.append({"type": "Missing DNS DMARC", "detail": f"No _dmarc.{sender_domain} policy published", "severity": "medium"})

    matched_urgency = [kw for kw in URGENCY_KEYWORDS if kw in (subject + " " + body_text).lower()]
    if matched_urgency:
        score += min(25, len(matched_urgency) * 8)
        indicators.append({"type": "Social Engineering", "detail": f"Urgency/credential lures: {', '.join(matched_urgency[:5])}", "severity": "high"})

    if suspicious_urls:
        score += min(30, len(suspicious_urls) * 12)
        indicators.append({"type": "Suspicious URLs", "detail": f"Detected {len(suspicious_urls)} suspicious link(s)", "severity": "high"})

    risk_score = min(100, score)
    severity = "critical" if risk_score >= 75 else "high" if risk_score >= 50 else "medium" if risk_score >= 25 else "low"

    return {
        "target": sender_domain or from_hdr or "raw-email",
        "risk_score": risk_score,
        "severity": severity,
        "headers": {
            "from": from_hdr,
            "reply_to": reply_to,
            "return_path": return_path,
            "subject": subject,
            "sender_domain": sender_domain,
        },
        "authentication": {
            "spf_header": spf_header,
            "dkim_header": dkim_header,
            "dmarc_header": dmarc_header,
            "dns_spf_records": dns_spf_records,
            "dns_dmarc_records": dns_dmarc_records,
        },
        "urls_found": urls,
        "suspicious_urls": suspicious_urls,
        "indicators": indicators,
        "summary": f"Email analysis scored {risk_score}/100 ({severity}) with {len(indicators)} indicator(s).",
    }
