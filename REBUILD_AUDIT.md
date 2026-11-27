# Cyber Sentinel X — Comprehensive Rebuild Audit (`REBUILD_AUDIT.md`)

**Branch:** `rebuild/v2-command-center` (branched cleanly from `main` @ `af861c6`)  
**Audit Date:** 2026-11-27

---

## 1. Environment & Reusable Infrastructure
- **Runtimes**: Node.js `v24.22.3`, npm `11.19.1`, Python `3.15.2`, Git `2.56.1`.
- **React Labs / React Bits**: `C:\Users\Shubham Chaudhary\.gemini\antigravity\scratch\react-bits` (TypeScript + Tailwind components, animations, backgrounds, text effects).
- **Autonomous Multi-Agent Ecosystem**: `antigravity-agent-ecosystem` with specialist subagents (`system-architect`, `frontend-engineer`, `backend-engineer`, `python-engineer`, `database-engineer`, `cybersecurity-auditor`, `qa-engineer`, `code-reviewer`, `documentation-specialist`).
- **MCP Servers**: `sqlite`, `playwright`, `github`, `filesystem`.
- **Reusable Assets**:
  - `.env.example`, `.gitignore`, `render.yaml`, `backend/Dockerfile`, `backend/.venv` (Python 3.15 prebuilt wheels installed), `frontend/node_modules`.
  - Backend core primitives (`config.py`, `database.py`, `security.py`, `rate_limiter.py`, `ai/provider.py`, `scanners/*`, `reporting.py`) provide a solid functional baseline that can be hardened and expanded.

---

## 2. Critical Shortcomings Identified in Previous Implementation

### A. Visual Identity & UI/UX Gaps
1. **Generic SaaS Card Grid**: `DashboardPage.tsx` uses generic card grids with `#050811` instead of the specified Futuristic Cyber Intelligence Command Center palette (`#070B14` primary, `#0D1424` secondary, `#111C2E` panel, `#00D4FF` cyan, `#4263EB` blue, `#8B5CF6` purple).
2. **Incomplete Navigation Structure (9 vs. 12 Required Pages)**:
   - Missing dedicated **Threat Intelligence** (`/threat-intel`) page.
   - Missing dedicated **Global Threat Map** (`/threat-map`) full-viewport 3D experience.
   - Missing dedicated **Incident Management** (`/incidents`) workflow distinct from **Investigations** (`/investigations`).
3. **Missing Framer Motion & Depth**: `framer-motion` was not installed; page transitions, floating HUD panels, and reduced-motion accessibility (`prefers-reduced-motion`) were absent.
4. **Inconsistent Loading / Empty / Error States**: `ReportsPage.tsx` and `SettingsPage.tsx` silently swallowed API errors (`.catch(() => {})`) with no error banners or retry actions.

### B. 3D Experience & Performance Problems
1. **Three.js Runtime Console Error**: `ThreatGlobe3D.tsx` uses `@react-three/drei`'s `<Line>` which triggered `THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN` in browser console.
2. **Non-Interactive 3D Elements**: Neither `ThreatGlobe3D` nor `NetworkTopology3D` supports clicking markers/nodes to inspect threat details, filtering by time/severity, or camera transitions.
3. **No Lazy Loading or WebGL Fallback**: 3D bundles (`three`, `@react-three/fiber`, `@react-three/drei`) were eagerly bundled into a single **1,537 kB** JS chunk, causing Vite chunk-size warnings, no `React.lazy` / `Suspense` loading screens, and no WebGL error boundary fallback.
4. **Label Overlap**: Floating `<Html>` labels on the globe overlapped during rotation.

### C. Backend, Architecture & Testing Gaps
1. **Test Isolation & Hanging Bug**: `test_server_comprehensive.py` hung on `test_network_mocked_topology_generation` because patching `app.services.scanners.network.socket.socket` interfered with `TestClient`/`anyio` socket usage; also `test_api.py` and `test_server_comprehensive.py` shared import-time SQLite engine state.
2. **Missing Domain Endpoints for 12-Page Architecture**:
   - No dedicated `/api/v1/threat-intel/feed` or `/api/v1/threat-intel/globe` endpoints with time-window filtering and explicit `is_demo` labeling.
   - No dedicated `/api/v1/incidents` vs `/api/v1/investigations` separation, nor investigation-specific PDF export (`/api/v1/reports/export/pdf?investigation_id=...`) or vulnerability PDF export.
   - `url_scanner.py` line 63 had a dead `if parsed.scheme == "https" or True` condition.
   - `User` and `ScanRecord` lacked explicit foreign key relationships (`user_id` -> `users.id`) and database indexes on severity/status.

---

## 3. Replacement Architecture Plan
1. **Safe Branching**: All rebuild work occurs on `rebuild/v2-command-center`; `main` remains untouched until all 9 phases pass verification.
2. **Frontend (`frontend/src`)**:
   - Design system tokens (`#070B14`, `#0D1424`, `#111C2E`, `#00D4FF`, `#4263EB`, `#8B5CF6`) + `framer-motion` + `React.lazy` code-splitting for 3D scenes + WebGL ErrorBoundary + `prefers-reduced-motion` support.
   - Central 3D Cyber Intelligence Command Center with interactive **Global Threat Globe** (selectable markers, HUD inspector, time/severity filters, custom Three.js `BufferGeometry` curves with zero `NaN` boundingSphere errors) and **3D Network Topology** (selectable nodes, segmentation rings, risk aura, node inspector).
   - Complete **12-page navigation** with full loading, empty, error, and success states.
3. **Backend (`backend/app`)**:
   - Clean relational SQLAlchemy models (`users`, `scan_records`, `investigations`, `investigation_events`, `incidents`, `audit_logs`) with proper FKs and indexes.
   - Dedicated endpoints for all 8 modules + Threat Intel + Incidents + PDF/JSON reports.
   - Zero-key baseline + graceful fallback + strict SSRF/authorization/rate-limit/audit controls.
