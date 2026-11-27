"""PDF and structured security report generation using ReportLab."""

import io
from datetime import datetime, timezone
from typing import List
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.models import Investigation, ScanRecord


def generate_security_pdf(
    scans: List[ScanRecord],
    investigations: List[Investigation],
    generated_by: str,
) -> bytes:
    """Generate a formatted PDF executive & technical security report."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, title="Cyber Sentinel X Security Report")
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("CYBER SENTINEL X — SECURITY ASSESSMENT REPORT", styles["Title"]))
    elements.append(
        Paragraph(
            f"Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')} | Analyst: {escape(generated_by)}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 16))

    # Executive Summary
    elements.append(Paragraph("1. Executive Summary", styles["Heading2"]))
    elements.append(
        Paragraph(
            f"Total Recorded Scans: {len(scans)} | Active/Recorded Investigations: {len(investigations)}",
            styles["Normal"],
        )
    )
    elements.append(Spacer(1, 12))

    # Recent Scans Table
    elements.append(Paragraph("2. Recent Security Scans", styles["Heading2"]))
    if scans:
        scan_data = [["Type", "Target", "Risk", "Severity", "Summary"]]
        for s in scans[:15]:
            scan_data.append([
                s.scan_type.upper(),
                s.target[:32],
                f"{s.risk_score}/100",
                s.severity.upper(),
                s.summary[:48],
            ])
        t = Table(scan_data, repeatRows=1)
        t.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ])
        )
        elements.append(t)
    else:
        elements.append(Paragraph("No scan records available.", styles["Normal"]))

    elements.append(Spacer(1, 16))

    # Investigations Table
    elements.append(Paragraph("3. Investigations & Incident Status", styles["Heading2"]))
    if investigations:
        inv_data = [["ID", "Title", "Severity", "Status", "Assigned To"]]
        for inv in investigations[:15]:
            inv_data.append([
                f"#{inv.id}",
                inv.title[:38],
                inv.severity.upper(),
                inv.status.upper(),
                inv.assigned_to,
            ])
        t2 = Table(inv_data, repeatRows=1)
        t2.setStyle(
            TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ])
        )
        elements.append(t2)
    else:
        elements.append(Paragraph("No investigations recorded.", styles["Normal"]))

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
