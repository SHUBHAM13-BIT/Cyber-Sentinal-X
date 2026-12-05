# Cyber Sentinel X

**Autonomous AI-Assisted Cybersecurity Intelligence & SOC Operations Platform**

Cyber Sentinel X is a full-stack, modular cybersecurity platform featuring a dark-mode SOC command center, interactive 3D visualizations (Global Threat Globe & Rotating 3D Network Topology), real non-destructive security scanners, an environment-configurable AI Security Assistant with automatic deterministic fallback, incident & evidence management, and PDF reporting.

---

## Key Features

- **3D SOC Command Center (`Dashboard`)**: Interactive 3D Global Threat Globe (`Three.js`), live risk KPIs, severity & module analytics (`Recharts`), scan history, and system health telemetry.
- **Phishing & Email Analysis**: Raw email header parsing, SPF/DKIM/DMARC inspection (header + live DNS TXT lookup), suspicious URL & homoglyph detection, and AI investigation reports.
- **URL & Website Security Scanner**: Non-destructive DNS (`A`, `MX`, `NS`, `TXT`), SSL/TLS certificate inspection, redirect chain tracing, HTTP security header auditing, SSRF protection, and optional VirusTotal enrichment.
- **Network Security Intelligence**: Authorized-only port exposure checks, service/risk classification, rotating **3D Network Topology** graph, hardening recommendations, and optional AbuseIPDB enrichment.
- **Vulnerability Intelligence**: Live NVD CVE API v2 search with CVSS severity classification and transparent curated local fallback when offline or rate-limited.
- **AI Security Assistant + RAG**: Configurable multi-provider router (`OpenAI`, `Gemini`, `Anthropic`, `Ollama`, or built-in `Deterministic` rule-based analyzer) enriched with Retrieval-Augmented Generation (RAG) citations from the 1,050+ verified cybersecurity knowledge base.
- **Scalable AI Training & Knowledge Engine**: 1,050+ curated, licensed defensive cases across 8 categories, TF-IDF + SVD cosine vector index (`pgvector`-ready), and scikit-learn ML classifiers (`RandomForest` / `LogisticRegression`) with stratified train/val/test evaluation and promotion gating.
- **System Health & Testing Center**: Live, persistent test execution dashboard running real `pytest` and `vitest` suites, displaying 15 test categories, module-wise verification status, execution logs, and downloadable test evidence.
- **Investigations & Incident Management**: Dedicated Investigations and Incident Management workflows, timeline events, evidence JSON, and immutable audit logs.
- **Reports & Analytics**: Executive PDF report generation (`ReportLab`) and JSON analytics export.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS v4, Three.js (`@react-three/fiber`, `@react-three/drei`), Recharts, Lucide Icons, React Bits animated components.
- **Backend**: Python FastAPI, SQLAlchemy 2.0 (SQLite default, PostgreSQL-ready via `DATABASE_URL`), Pydantic v2, JWT (`python-jose`), `bcrypt`, `dnspython`, `httpx`, `reportlab`.
- **Deployment**: Render Blueprint (`render.yaml`) & `backend/Dockerfile`.

---

## Quick Start

See [INSTALLATION.md](./INSTALLATION.md) for full setup instructions, or run locally:

```bash
# Backend
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open the local development URL (`http://localhost:5173`) — public SOC access is enabled immediately with no hardcoded demo credentials. Set `ADMIN_API_KEY` in `.env` if you want to guard sensitive training/testing endpoints via the `X-Admin-Key` header in production.
