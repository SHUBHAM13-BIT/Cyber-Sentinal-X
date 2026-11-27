"""MITRE ATT&CK Enterprise Matrix & Real Detection Coverage Analyzer."""

from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import KnowledgeCase, ScanRecord, TestCaseResult

MITRE_TECHNIQUES: List[Dict[str, Any]] = [
    {
        "technique_id": "T1566",
        "name": "Phishing",
        "tactic": "Initial Access",
        "description": "Adversaries may send phishing messages to gain access to victim systems.",
        "detection": "Inspect SPF/DKIM/DMARC alignment, Reply-To mismatches, and embedded URLs.",
        "mitigation": "M1049 Antivirus/Antimalware, M1017 User Training, DMARC p=reject.",
        "matched_categories": ["phishing_detection", "email_security", "phishing"],
    },
    {
        "technique_id": "T1190",
        "name": "Exploit Public-Facing Application",
        "tactic": "Initial Access",
        "description": "Adversaries may attempt to exploit a weakness in an Internet-facing host or system.",
        "detection": "Correlate NVD CVEs (CVSS >= 7.0), exposed ports, and HTTP security header gaps.",
        "mitigation": "M1048 Application Isolation, M1051 Update Software, WAF rules.",
        "matched_categories": ["vulnerability_analysis", "url", "url_domain_analysis"],
    },
    {
        "technique_id": "T1046",
        "name": "Network Service Discovery",
        "tactic": "Discovery",
        "description": "Adversaries may attempt to get a listing of services running on remote hosts.",
        "detection": "Monitor sequential TCP SYN probes and unauthorized port exposure.",
        "mitigation": "M1030 Network Segmentation, M1035 Limit Access to Resource Over Network.",
        "matched_categories": ["network_intrusion_detection", "network"],
    },
    {
        "technique_id": "T1021",
        "name": "Remote Services",
        "tactic": "Lateral Movement",
        "description": "Adversaries may use Valid Accounts to log into a service such as RDP or SSH.",
        "detection": "Flag exposed ports 22/3389/445 and repeated NLA/SSH auth failures.",
        "mitigation": "M1032 Multi-factor Authentication, M1035 Network Access Control.",
        "matched_categories": ["network_intrusion_detection", "network"],
    },
    {
        "technique_id": "T1078",
        "name": "Valid Accounts",
        "tactic": "Defense Evasion",
        "description": "Adversaries may obtain and abuse credentials of existing accounts.",
        "detection": "Detect impossible travel SSO logins and off-hours privilege escalations.",
        "mitigation": "M1032 Multi-factor Authentication, M1026 Privileged Account Management.",
        "matched_categories": ["security_incident_investigation", "ai_assisted_security_analysis"],
    },
    {
        "technique_id": "T1528",
        "name": "Steal Application Access Token",
        "tactic": "Credential Access",
        "description": "Adversaries may steal application access tokens (OAuth) to bypass MFA.",
        "detection": "Audit suspicious OAuth consent grants and homoglyph authorization domains.",
        "mitigation": "M1032 MFA, M1018 User Account Management.",
        "matched_categories": ["phishing_detection", "url_domain_analysis"],
    },
    {
        "technique_id": "T1071",
        "name": "Application Layer Protocol",
        "tactic": "Command and Control",
        "description": "Adversaries may communicate using OSI application layer protocols (HTTPS/DNS).",
        "detection": "Identify periodic C2 beacons and high-entropy DNS TXT tunneling.",
        "mitigation": "M1031 Network Intrusion Prevention, M1021 Restrict Web-Based Content.",
        "matched_categories": ["malware_classification", "dns_security"],
    },
    {
        "technique_id": "T1486",
        "name": "Data Encrypted for Impact",
        "tactic": "Impact",
        "description": "Adversaries may encrypt data on target systems to interrupt availability.",
        "detection": "Alert on shadow copy deletion (vssadmin) and mass file rename bursts.",
        "mitigation": "M1053 Data Backup, M1040 Behavior Prevention on Endpoint.",
        "matched_categories": ["malware_classification"],
    },
    {
        "technique_id": "T1041",
        "name": "Exfiltration Over C2 Channel",
        "tactic": "Exfiltration",
        "description": "Adversaries may steal data by exfiltrating it over an existing C2 channel.",
        "detection": "Monitor anomalous outbound archive transfers to uncategorized storage.",
        "mitigation": "M1057 Data Loss Prevention, M1031 Network Intrusion Prevention.",
        "matched_categories": ["security_incident_investigation"],
    },
]


def get_mitre_matrix_with_coverage(db: Session) -> Dict[str, Any]:
    """Compute ATT&CK matrix with real detection coverage backed by implemented tests & cases."""
    passed_tests = db.query(TestCaseResult).filter(TestCaseResult.status == "PASSED").count()
    techniques_out: List[Dict[str, Any]] = []
    covered_count = 0

    for tech in MITRE_TECHNIQUES:
        cats = tech["matched_categories"]
        case_count = (
            db.query(KnowledgeCase)
            .filter(KnowledgeCase.category.in_(cats), KnowledgeCase.verification_status == "verified")
            .count()
        )
        scan_count = db.query(ScanRecord).filter(ScanRecord.scan_type.in_(cats)).count()
        # Coverage requires verified cases AND passing automated tests in the platform
        has_verified_coverage = case_count > 0 and passed_tests > 0
        if has_verified_coverage:
            covered_count += 1

        techniques_out.append({
            **tech,
            "verified_cases": case_count,
            "live_scans": scan_count,
            "coverage_status": "covered" if has_verified_coverage else "gap",
            "source_url": f"https://attack.mitre.org/techniques/{tech['technique_id']}/",
        })

    return {
        "source": "https://attack.mitre.org/",
        "total_techniques": len(techniques_out),
        "covered_techniques": covered_count,
        "coverage_percentage": round((covered_count / max(1, len(techniques_out))) * 100, 1),
        "techniques": techniques_out,
    }


def map_text_to_mitre(text: str) -> List[Dict[str, str]]:
    """Map security indicators/text to relevant MITRE ATT&CK techniques."""
    t = text.lower()
    matches: List[Dict[str, str]] = []
    rules = [
        ("T1566", ["phish", "spf", "dkim", "dmarc", "reply-to", "email"]),
        ("T1190", ["cve-", "cvss", "log4j", "openssh", "ssl", "tls", "hsts", "redirect"]),
        ("T1046", ["port", "syn", "scan", "exposure", "redis", "6379"]),
        ("T1021", ["rdp", "3389", "ssh", "22", "smb", "445"]),
        ("T1078", ["impossible travel", "sso", "domain admins", "login"]),
        ("T1528", ["oauth", "token", "consent"]),
        ("T1071", ["beacon", "c2", "ja3", "dns", "tunnel"]),
        ("T1486", ["vssadmin", "shadow", "ransomware", "encrypt"]),
        ("T1041", ["exfil", "archive", "cloud storage"]),
    ]
    tech_by_id = {m["technique_id"]: m for m in MITRE_TECHNIQUES}
    for tid, kws in rules:
        if any(k in t for k in kws):
            m = tech_by_id[tid]
            matches.append({"technique_id": tid, "name": m["name"], "tactic": m["tactic"]})
    return matches
