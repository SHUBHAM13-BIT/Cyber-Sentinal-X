# Security Policy & Responsible Use

## Authorized Testing Only
Cyber Sentinel X is designed strictly for **authorized defensive security analysis**.
- Network port exposure checks require explicit `authorized: true` confirmation.
- URL scanning enforces SSRF protections blocking loopback, link-local, and private network targets.
- Do not scan systems or domains without explicit written authorization.

## Credential & Secrets Hygiene
- Never commit `.env` files, API keys, JWT secrets, or database credentials.
- In production, always set a strong random `SECRET_KEY` (64+ characters) and restrict `CORS_ORIGINS`.
- Rotate the default seeded analyst credentials immediately upon production deployment.

## Implemented Controls
- **Authentication**: Bcrypt password hashing + signed HS256 JWT tokens.
- **Rate Limiting**: Sliding-window per-IP rate limiting middleware (`429 Too Many Requests`).
- **Audit Logging**: All logins, registrations, scans, AI analyses, and investigation mutations are logged in `audit_logs`.
- **Safe Error Handling**: Unhandled exceptions return generic 500 responses without leaking stack traces.
