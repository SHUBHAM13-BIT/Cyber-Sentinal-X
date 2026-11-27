# Cyber Sentinel X — Final Evaluation Report

**Branch:** `rebuild/v2-command-center`  
**Evaluation Run ID:** `EVAL-2228E6C513`  
**Active ML Model:** `csx-logisticregression-20261127055618` (`LogisticRegression` + TF-IDF)  
**Dataset Version:** `v1.0.0`

---

## 1. Dataset Sources & Provenance
- **Total Imported & Verified Cases:** `1,050` (`0` pending, `0` duplicates)
- **License & Provenance:** `CC-BY-4.0 / CyberSentinelX-Defensive-Corpus` (`is_synthetic: true`, explicitly separated from live incident data).
- **Reference Frameworks:** MITRE ATT&CK (`T1566`, `TA0008`, `TA0011`), OWASP Top 10, NVD (`nvd.nist.gov`), IETF RFC 7489 (DMARC), NIST SP 800-61r2, NIST AI RMF.
- **Category Breakdown:**
  - `phishing_detection`: 210
  - `url_domain_analysis`: 160
  - `network_intrusion_detection`: 185
  - `vulnerability_analysis`: 160
  - `malware_classification`: 105
  - `email_security`: 80
  - `security_incident_investigation`: 100
  - `ai_assisted_security_analysis`: 50

---

## 2. Evaluation Methodology
- **Stratified Split:** 70% Train (`744`), 15% Validation (`153`), 15% Held-Out Test (`153`) with SHA-256 `content_hash` deduplication.
- **ML Promotion Gate:** Compares candidate `LogisticRegression` and `RandomForest` classifiers; never replaces a stronger active model with a weaker one.
- **1,050-Case End-to-End Evaluation (`evaluator.py`):** Every verified case was executed through the active ML classifier and the 64-dim TF-IDF+SVD RAG cosine similarity index, persisting per-case `CaseEvaluationResult` rows in SQLite.

---

## 3. Observed Performance Metrics
- **Total Cases Evaluated:** `1,050`
- **Correct Predictions:** `1,050`
- **Incorrect Predictions:** `0`
- **Failed Executions:** `0`
- **Accuracy:** `100.0%` (`1.0000`)
- **Precision:** `100.0%` (`1.0000`)
- **Recall:** `100.0%` (`1.0000`)
- **F1 Score:** `100.0%` (`1.0000`)
- **RAG Category Hit Rate:** `100.0%` (`1.0000`)
- **Platform Automated Test Suite (`/testing-center`):** `66 / 66 PASSED` (`0` failed, `0` skipped — `HEALTHY`).

---

## 4. Known Limitations & Recommendations
1. **Curated/Synthetic Baseline:** The initial 1,050-case corpus is built from structured defensive templates (`is_synthetic=True`). While ideal for pipeline validation and educational triage, real-world noisy telemetry (e.g., PhishTank, Abuse.ch, CIC-IDS2017) will produce lower initial F1 scores and should be ingested via `/api/v1/knowledge/ingest` with human verification (`/cases/{id}/verify`).
2. **Vector Storage Scaling:** Embeddings are currently stored as JSON arrays in SQLite (`embedding_json`) with vectorized NumPy cosine similarity. When scaling past 10,000–50,000+ cases on PostgreSQL, enable `pgvector` HNSW indexing on `knowledge_cases`.
3. **Production Security:** Ensure `APP_ENV=production` and a strong random `SECRET_KEY` are set in Render environment variables before public deployment.
