# Dataset Manifest — Cyber Sentinel X

## 1. Knowledge Base Corpus (`knowledge_cases`, `v1.0.0`)
- **Total Verified Cases:** `1,050` (`0` pending, `0` duplicates)
- **Origin:** Curated & licensed synthetic defensive templates (`is_synthetic: true`, `CC-BY-4.0 / CyberSentinelX-Defensive-Corpus`)
- **Splits:** Stratified 70% Train (`744`), 15% Validation (`153`), 15% Test (`153`)

## 2. Workstream B Validated Dataset (`datasets/validated_1000_records.jsonl`)
- **Total Validated Records:** `1,000` (`0` duplicates, `0` rejected)
- **Origins:** `40` real live **NIST NVD CVE API v2** records (`Public Domain`) + `960` curated/synthetic defensive records (`CC-BY-4.0`)
- **Category Allocation:**
  - `network_intrusion_detection`: 250
  - `phishing_and_email_analysis`: 150
  - `url_and_domain_analysis`: 150
  - `vulnerability_intelligence`: 150
  - `malware_classification`: 100
  - `dns_security`: 75
  - `security_incident_analysis`: 75
  - `iot_and_cloud_security`: 50
