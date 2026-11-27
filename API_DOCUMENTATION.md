# Cyber Sentinel X — API Documentation

Base URL: `/api/v1` (Health check at `/api/health`)

All `/api/v1/*` routes except `/auth/register` and `/auth/login` require a Bearer JWT:
`Authorization: Bearer <access_token>`

## Health
- `GET /api/health` — Returns `{ "status": "healthy", "service": "Cyber Sentinel X", "database": "connected" }`.

## Authentication
- `POST /api/v1/auth/register` — `{ email, username, password }` -> `{ access_token, user }`.
- `POST /api/v1/auth/login` — `{ username, password }` -> `{ access_token, user }`.
- `GET /api/v1/auth/me` — Current authenticated user profile.

## Dashboard
- `GET /api/v1/dashboard/overview` — SOC KPIs, severity/type breakdowns, recent scans, investigations, 3D globe arcs, and system health.

## Security Scanners
- `POST /api/v1/phishing/analyze` — `{ raw_email, sender_domain_override? }` -> SPF/DKIM/DMARC, suspicious URLs, indicators, risk score, AI analysis.
- `POST /api/v1/url/scan` — `{ url, authorized: true }` -> DNS, SSL/TLS, redirect chain, security headers, optional VirusTotal. Blocks private/loopback SSRF targets.
- `POST /api/v1/network/analyze` — `{ target, ports?, authorized: true }` -> Requires `authorized=true` (HTTP 403 otherwise). Returns open ports, risk score, 3D topology nodes, recommendations.
- `GET /api/v1/vulnerabilities/search?q=<query>&limit=10` — Searches NVD CVE API v2 with local fallback.

## AI Security Assistant
- `GET /api/v1/ai/status` — Active AI provider and configured integrations (non-secret).
- `POST /api/v1/ai/analyze` — `{ prompt, mode: "explain"|"summarize"|"remediate"|"report"|"chat", context? }`.

## Investigations & Reports
- `GET /api/v1/investigations` — List all investigations and timeline events.
- `POST /api/v1/investigations` — `{ title, description, severity, assigned_to? }`.
- `PATCH /api/v1/investigations/{id}` — Update `title`, `description`, `severity`, `status`, or `assigned_to`.
- `POST /api/v1/investigations/{id}/events` — `{ event_type, description, evidence? }`.
- `GET /api/v1/reports/summary` — Analytics summary.
- `GET /api/v1/reports/export/pdf` — Download formatted PDF security assessment report.

## Settings & Audit
- `GET /api/v1/settings/status` — Non-secret environment, DB engine, AI, and threat intel status.
- `GET /api/v1/settings/audit-logs?limit=50` — Recent immutable audit log entries.
