# Agent Capability Map — Antigravity Multi-Agent Ecosystem

Verified from `C:\Users\Shubham Chaudhary\.gemini\antigravity\scratch\antigravity-agent-ecosystem\.agents\agents\` and active `<subagents>` registry.

| Agent Slug | Role / Specialization | Assigned Workstream(s) | Capabilities & MCP Access | Limitations |
|---|---|---|---|---|
| `orchestrator` | Central Project Manager & Coordinator | Central Coordination (P0–P7) | Task decomposition, dependency tracking, conflict resolution, integration gatekeeping | Delegates domain execution rather than hoarding all work |
| `system-architect` | Software Architecture & ADRs | P0 Architecture, `ARCHITECTURE.md` | `filesystem` (read), `sqlite` (schema read) | Read-only; produces specs/contracts |
| `frontend-engineer` | React, TypeScript, Tailwind, Three.js, Vite | Workstream A (Frontend) & B (3D) | `filesystem`, `playwright`, React Bits integration | No direct DB writes |
| `backend-engineer` | FastAPI, REST APIs, Auth, Middleware | Workstream C (Backend) | `filesystem`, `sqlite` (dev read) | Must coordinate schema changes with `database-engineer` |
| `python-engineer` | Python 3.15+, ML (`scikit-learn`), RAG, Scanners | Workstream E, F, G, H | `filesystem`, `sqlite`, terminal (`pytest`) | Coordinates API routes with `backend-engineer` |
| `database-engineer` | SQLAlchemy ORM, Indexing, Migrations | Workstream D (Database) | `sqlite`, schema & query optimization | Destructive writes/drops approval-gated |
| `cybersecurity-auditor` | OWASP Top 10, SSRF, Secret Hygiene, Auth | Workstream E & Security Review | `filesystem` (read), `github` (read) | External host scanning prohibited without auth |
| `qa-engineer` | Pytest, Vitest, Playwright E2E, Testing Center | Workstream I (QA) | `filesystem`, `playwright`, `sqlite` | Must report only real executed test results |
| `performance-engineer` | Bundle Splitting, WebGL Optimization, Latency | Workstream B & I (Perf) | `filesystem`, `playwright` | Profiles real build/runtime metrics |
| `documentation-specialist` | README, API Contracts, Schema, Progress Logs | Workstream J (Docs) | `filesystem`, `github` (read) | Must verify all file paths & outputs |
| `browser` | Live Webview Browser E2E Verification | Workstream I (E2E & Screenshots) | Webview browser, screenshot evidence (`flash` model) | Sandboxed; no shell access |
| `code-reviewer` | Clean Code, SOLID, Diff Sign-off | Integration Gate | `filesystem` (read), `github` (read) | Read-only review |
| `devops-engineer` | Docker, Render Blueprint, CI/CD | P7 Deployment | `filesystem`, `github` (read) | Deployments approval-gated |
