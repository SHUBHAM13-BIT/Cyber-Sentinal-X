# Dataset Validation, Model & Test Execution Summary

## Dataset Validation (`DATASET_VALIDATION_REPORT`)
- **Validated Records (`datasets/validated_1000_records.jsonl`):** `1,000 / 1,000` passed schema, label, license, and SHA-256 deduplication checks (`0` rejected, `0` duplicates).
- **Verified Knowledge Cases (`knowledge_cases`):** `1,050 / 1,050` verified with 100% 64-dim RAG embedding coverage.

## Module-Routed Dataset Testing (`DSET-F53F407EE0`)
- **Total Tested:** `1,000` | **Correct:** `975` | **Incorrect:** `25` | **Failed Executions:** `0`
- **Accuracy:** `97.5%` | **Precision:** `96.55%` | **Recall:** `100.0%` | **F1:** `98.25%`
- **RAG Precision@3:** `100.0%` | **RAG Citation Correctness:** `100.0%`
- **Category Breakdown:**
  - `network_intrusion_detection`: 250/250
  - `phishing_and_email_analysis`: 150/150 (routed via `analyze_email`)
  - `url_and_domain_analysis`: 150/150
  - `vulnerability_intelligence`: 147/150 (3 real NVD CVE edge descriptions)
  - `malware_classification`: 100/100
  - `dns_security`: 63/75 (12 unseen DNS wording variants)
  - `security_incident_analysis`: 75/75 (routed via RAG + AI Assistant + ML)
  - `iot_and_cloud_security`: 40/50 (10 unseen IoT/cloud wording variants)

## 1,050-Case Knowledge Base Evaluation (`EVAL-2228E6C513`)
- **Model:** `csx-logisticregression-20261127055618`
- **Total Evaluated:** `1,050` | **Correct:** `1,050` | **Incorrect:** `0` | **Failed:** `0`
- **Accuracy / Precision / Recall / F1 / RAG Hit Rate:** `100.0%`
