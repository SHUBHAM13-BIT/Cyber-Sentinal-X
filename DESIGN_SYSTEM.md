# Design System — Cyber Sentinel X

## Color Tokens
- Primary Background: `#070B14`
- Secondary Background: `#0D1424`
- Panel Surface: `#111C2E` (`hud-panel` glassmorphism + subtle cyan corner brackets)
- Primary Accent: `#00D4FF` (Cyber Cyan)
- Secondary Accent: `#4263EB` (Electric Blue)
- Tertiary Accent: `#8B5CF6` (Violet)
- Semantic Status: Success `#22C55E` | Warning `#F59E0B` | Critical `#EF4444`

## Typography
- Display Headings: `Space Grotesk`
- Body UI: `Inter`
- Technical Telemetry / IDs / Logs: `JetBrains Mono`

## Accessibility & Motion
- `GlassPanel` respects `prefers-reduced-motion` via Framer Motion's `useReducedMotion()`.
- 3D WebGL scenes (`ThreatGlobe3D`, `NetworkTopology3D`) are code-split via `React.lazy` + `Suspense` and protected by `WebGLErrorBoundary`.
