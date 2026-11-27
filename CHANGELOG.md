# Changelog

## [1.0.0] - 2026-11-27
### Added
- FastAPI backend with SQLAlchemy 2.0 (SQLite default + PostgreSQL migration support).
- JWT authentication, bcrypt password hashing, RBAC, sliding-window rate limiter, and immutable audit logs.
- Phishing & Email Analyzer (headers, SPF/DKIM/DMARC, suspicious URLs).
- URL & Website Scanner (DNS, SSL/TLS, redirect chain, HTTP security headers, SSRF guardrails, optional VirusTotal).
- Network Security Intelligence (authorized port checks, risk scoring, 3D topology nodes, optional AbuseIPDB).
- Vulnerability Intelligence (NVD CVE API v2 with curated local fallback).
- Configurable AI Security Assistant (`openai`, `gemini`, `anthropic`, `ollama`, automatic `deterministic` fallback).
- Investigation & Incident Management with timeline events and ReportLab PDF export.
- React 18 + TypeScript + Tailwind CSS v4 frontend with React Bits animations, Three.js Global Threat Globe, and 3D Network Topology.
- Render deployment Blueprint (`render.yaml`) and `backend/Dockerfile`.
