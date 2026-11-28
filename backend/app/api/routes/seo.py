# SEO static file routes - serve sitemap.xml, robots.txt, llms.txt from FastAPI.
# These are fallback routes on the API origin for crawlers that probe the API domain.
# Primary copies are served by the Render static site (frontend/public/).

from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

router = APIRouter(tags=["SEO"])

SITE_URL = "https://cyber-sentinel-x-web.onrender.com"


@router.get("/robots.txt", include_in_schema=False)
def robots_txt():
    content = (
        "User-agent: *\n"
        "Allow: /api/health\n"
        "Allow: /api/v1/\n"
        "Disallow: /api/v1/auth/\n"
        "Disallow: /api/v1/settings/\n"
        f"Sitemap: {SITE_URL}/sitemap.xml\n"
    )
    return PlainTextResponse(content, media_type="text/plain")


@router.get("/sitemap.xml", include_in_schema=False)
def sitemap_xml():
    urls = [
        ("/", "1.0", "weekly"),
        ("/threat-intel", "0.9", "daily"),
        ("/threat-map", "0.9", "daily"),
        ("/phishing", "0.8", "weekly"),
        ("/url-scanner", "0.8", "weekly"),
        ("/vulnerabilities", "0.8", "weekly"),
        ("/incidents", "0.8", "daily"),
        ("/mitre-attack", "0.8", "weekly"),
        ("/ai-assistant", "0.8", "weekly"),
    ]
    items = "\n".join(
        f"  <url><loc>{SITE_URL}{path}</loc>"
        f"<priority>{priority}</priority>"
        f"<changefreq>{freq}</changefreq></url>"
        for path, priority, freq in urls
    )
    content = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{items}\n"
        "</urlset>"
    )
    return PlainTextResponse(content, media_type="application/xml")


@router.get("/llms.txt", include_in_schema=False)
def llms_txt():
    content = (
        "# Cyber Sentinel X\n\n"
        "> AI-Assisted Cybersecurity Intelligence & SOC Operations Platform\n\n"
        "## What is Cyber Sentinel X?\n"
        "Full-stack AI-powered cybersecurity platform for SOC teams.\n"
        "Real-time threat intelligence, 3D global threat mapping, phishing detection,\n"
        "vulnerability management, incident response, MITRE ATT&CK mapping, and AI assistant.\n\n"
        "## API Base URL\n"
        "https://cyber-sentinel-x-api.onrender.com\n\n"
        "## Docs\n"
        "https://cyber-sentinel-x-api.onrender.com/docs\n\n"
        "## Live App\n"
        f"{SITE_URL}\n"
    )
    return PlainTextResponse(content, media_type="text/plain")
