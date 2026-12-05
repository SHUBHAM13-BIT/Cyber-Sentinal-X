"""Automated repository secret & security hygiene scanner for Cyber Sentinel X."""

from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
EXCLUDE_DIRS = {"node_modules", ".venv", ".git", "dist", ".pytest_cache", "__pycache__"}
SECRET_PATTERNS = [
    (re.compile(r"sk-[A-Za-z0-9]{20,}"), "OpenAI-style API key"),
    (re.compile(r"AIza[0-9A-Za-z\-_]{35}"), "Google/Gemini API key"),
    (re.compile(r"gh[po]_[A-Za-z0-9]{36}"), "GitHub token"),
    (re.compile(r"github_pat_[A-Za-z0-9_]{20,}"), "GitHub fine-grained PAT"),
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS access key ID"),
    (re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"), "Private key block"),
]

ALLOWLIST_TEST_MARKERS = ("sk-test-", "test_suite", ".env.example")


def main() -> int:
    findings = []
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        if any(part in EXCLUDE_DIRS for part in path.parts):
            continue
        if path.suffix in {".db", ".joblib", ".png", ".webp", ".pyc"} or path.stat().st_size > 1_500_000:
            continue
        rel = str(path.relative_to(ROOT))
        if rel == "scripts\\security_scan.py" or rel == "scripts/security_scan.py":
            continue
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for lineno, line in enumerate(text.splitlines(), 1):
            if any(m in line or m in rel for m in ALLOWLIST_TEST_MARKERS):
                continue
            for regex, label in SECRET_PATTERNS:
                if regex.search(line):
                    findings.append(f"{rel}:{lineno}: potential {label}")
    if findings:
        print("SECRET SCAN FAILED:")
        for f in findings:
            print(f"  - {f}")
        return 1
    print("Security secret scan passed: 0 live secrets detected.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
