"""Relational Security Knowledge Graph built dynamically over real platform records."""

from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.models import Incident, Investigation, KnowledgeCase, ScanRecord
from app.services.intelligence.mitre_attack import map_text_to_mitre


def build_security_knowledge_graph(
    db: Session,
    search: Optional[str] = None,
    entity_type: Optional[str] = None,
) -> Dict[str, Any]:
    """Build searchable entity-relationship graph from Scans, Investigations, Incidents, Cases & ATT&CK."""
    nodes: Dict[str, Dict[str, Any]] = {}
    edges: List[Dict[str, str]] = []

    def add_node(nid: str, label: str, ntype: str, severity: str = "low", meta: str = ""):
        if nid not in nodes:
            nodes[nid] = {
                "id": nid,
                "label": label[:80],
                "type": ntype,
                "severity": severity,
                "meta": meta[:160],
            }

    # 1. Scan Records -> Targets & ATT&CK Techniques
    scans = db.query(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(25).all()
    for s in scans:
        s_id = f"scan-{s.id}"
        t_type = "domain" if s.scan_type in ("url", "phishing") else "ip"
        add_node(s_id, f"{s.scan_type.upper()}: {s.target}", t_type, s.severity, s.summary)
        for m in map_text_to_mitre(f"{s.target} {s.summary} {s.findings_json[:300]}"):
            m_id = f"mitre-{m['technique_id']}"
            add_node(m_id, f"{m['technique_id']} {m['name']}", "technique", "medium", m["tactic"])
            edges.append({"source": s_id, "target": m_id, "relation": "MAPS_TO_TECHNIQUE"})

    # 2. Investigations & Incidents
    for inv in db.query(Investigation).order_by(Investigation.updated_at.desc()).limit(15).all():
        i_id = f"inv-{inv.id}"
        add_node(i_id, f"INV-{inv.id}: {inv.title}", "investigation", inv.severity, inv.status)
        for m in map_text_to_mitre(f"{inv.title} {inv.description}"):
            m_id = f"mitre-{m['technique_id']}"
            add_node(m_id, f"{m['technique_id']} {m['name']}", "technique", "medium", m["tactic"])
            edges.append({"source": i_id, "target": m_id, "relation": "MAPS_TO_TECHNIQUE"})

    for inc in db.query(Incident).order_by(Incident.updated_at.desc()).limit(15).all():
        inc_id = f"inc-{inc.id}"
        add_node(inc_id, f"INC-{inc.id}: {inc.title}", "incident", inc.severity, inc.affected_asset)
        if inc.affected_asset:
            asset_id = f"asset-{inc.affected_asset.lower()}"
            add_node(asset_id, inc.affected_asset, "ip", inc.severity, "Affected Asset")
            edges.append({"source": inc_id, "target": asset_id, "relation": "CONTAINS_INDICATOR"})

    # 3. Sample verified Knowledge Cases & ATT&CK links
    sample_cases = (
        db.query(KnowledgeCase)
        .filter(KnowledgeCase.verification_status == "verified")
        .limit(12)
        .all()
    )
    for c in sample_cases:
        c_id = f"case-{c.case_id}"
        add_node(c_id, f"{c.case_id} ({c.subcategory})", "case", c.severity, c.source_reference)
        for m in map_text_to_mitre(c.input_indicators):
            m_id = f"mitre-{m['technique_id']}"
            add_node(m_id, f"{m['technique_id']} {m['name']}", "technique", "medium", m["tactic"])
            edges.append({"source": c_id, "target": m_id, "relation": "REFERENCES_TECHNIQUE"})

    node_list = list(nodes.values())
    if entity_type:
        node_list = [n for n in node_list if n["type"] == entity_type]
    if search:
        q = search.lower()
        node_list = [n for n in node_list if q in n["label"].lower() or q in n["meta"].lower()]

    visible_ids = {n["id"] for n in node_list}
    filtered_edges = [e for e in edges if e["source"] in visible_ids and e["target"] in visible_ids]

    return {
        "total_nodes": len(node_list),
        "total_edges": len(filtered_edges),
        "nodes": node_list,
        "edges": filtered_edges,
    }
