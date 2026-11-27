# Cyber Sentinel X — System Architecture

## 1. Overview
Cyber Sentinel X is a modular, AI-assisted cybersecurity intelligence and SOC operations platform built with a **React + TypeScript + Tailwind CSS + Three.js** frontend and a **Python FastAPI + SQLAlchemy** backend.

## 2. Architectural Principles
- **Clean Layered Backend**: `api/routes` (HTTP & validation) -> `services` (domain logic, scanners, AI providers) -> `models` (SQLAlchemy ORM) -> `core` (config, security, logging, rate limiting).
- **Database Portability**: SQLAlchemy 2.0 ORM with `DATABASE_URL` abstraction. Runs on **SQLite** in Phase 1 / local dev and migrates seamlessly to **PostgreSQL** (e.g., Render Managed PostgreSQL) without code changes.
- **Zero-Key Baseline + Graceful Fallback**:
  - **AI Provider Router**: Supports `openai`, `gemini`, `anthropic`, `ollama`, and `deterministic`. In `auto` mode, selects the first configured provider and falls back to the deterministic rule-based security analyzer if no key/service is reachable.
  - **Native Security Scanners**: DNS (`dnspython`), SSL/TLS (`ssl`/`socket`), SPF/DKIM/DMARC header parsing, authorized port/banner checks, and NVD CVE API v2 (with local curated CVE fallback) all function without paid keys, while optionally enriching results with VirusTotal / AbuseIPDB when configured.
- **Security by Design**:
  - JWT authentication + role-based access (`admin`, `analyst`, `viewer`)
  - Bcrypt password hashing
  - Sliding-window rate limiting
  - Strict input validation & SSRF/authorization guardrails on network/URL scanners
  - Immutable audit logs for security-sensitive actions

## 3. Database Schema
- `users`: `id`, `email`, `username`, `hashed_password`, `role`, `is_active`, `created_at`
- `scan_records`: `id`, `scan_type` (`phishing` | `url` | `network` | `cve`), `target`, `risk_score`, `severity`, `summary`, `findings_json`, `ai_analysis`, `created_by`, `created_at`
- `investigations`: `id`, `title`, `description`, `severity`, `status` (`open` | `in_progress` | `contained` | `closed`), `assigned_to`, `created_by`, `created_at`, `updated_at`
- `investigation_events`: `id`, `investigation_id`, `event_type`, `description`, `evidence_json`, `actor`, `created_at`
- `audit_logs`: `id`, `actor`, `action`, `resource_type`, `resource_id`, `details`, `ip_address`, `created_at`

## 4. API Contracts (`/api/v1`)
- `GET /api/health` — Service & DB health check
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- `GET /api/v1/dashboard/overview` — Real-time SOC metrics, threat globe arcs, recent scans, system health
- `POST /api/v1/phishing/analyze` — Email header, SPF/DKIM/DMARC, URL & indicator analysis
- `POST /api/v1/url/scan` — URL reputation, DNS, SSL/TLS, redirect chain & security headers
- `POST /api/v1/network/analyze` — Authorized IP/host reputation, port exposure & topology intelligence
- `GET /api/v1/vulnerabilities/search`, `GET /api/v1/vulnerabilities/{cve_id}` — CVE & CVSS intelligence
- `POST /api/v1/ai/analyze` — AI Security Assistant (explain, summarize, remediate, report)
- `GET/POST/PATCH /api/v1/investigations`, `POST /api/v1/investigations/{id}/events` — Incident & evidence management
- `GET /api/v1/reports/summary`, `GET /api/v1/reports/export/pdf`, `GET /api/v1/reports/export/json` — Analytics & PDF export
- `GET /api/v1/settings/status`, `GET /api/v1/audit-logs` — Integration status & audit trail

## 5. Frontend Architecture (`frontend/src`)
- **9 Pages**: Dashboard (with 3D Threat Globe & 3D SOC Command Center), Phishing Analysis, URL Scanner, Network Intelligence (with Rotating 3D Network Topology), Vulnerability Intelligence, AI Security Assistant, Investigations, Reports, Settings.
- **React Bits Integration**: Animated components (`DecryptedText`, `ShinyText`, `Magnet`, `SpotlightCard` / `GlareHover`, `Particles` / `GridScan` / `Aurora`) adapted from local `react-bits` repository.
