"""Autonomous Threat Hunter & Cyber Intelligence Brain Coordinator."""

from typing import Any, Dict, List
from sqlalchemy.orm import Session

from app.models.models import Incident, Investigation, ScanRecord
from app.services.ai.provider import AIProviderRouter
from app.services.intelligence.knowledge_graph import build_security_knowledge_graph
from app.services.intelligence.mitre_attack import map_text_to_mitre
from app.services.knowledge.ml_engine import predict_threat
from app.services.knowledge.rag_engine import semantic_retrieve


async def run_cyber_brain_correlation(
    db: Session,
    query: str,
    category: str = "",
) -> Dict[str, Any]:
    """
    Central Cyber Intelligence Brain: correlates verified telemetry, RAG knowledge,
    ML predictions, MITRE ATT&CK mappings, and AI hypotheses with strict provenance separation.
    """
    # 1. Verified Evidence from local Scans, Investigations & Incidents
    q_lower = query.lower()
    matching_scans = [
        {"id": s.id, "type": s.scan_type, "target": s.target, "risk_score": s.risk_score, "severity": s.severity}
        for s in db.query(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(20).all()
        if any(tok in f"{s.target} {s.summary}".lower() for tok in q_lower.split()[:4])
    ][:5]

    matching_investigations = [
        {"id": inv.id, "title": inv.title, "severity": inv.severity, "status": inv.status}
        for inv in db.query(Investigation).order_by(Investigation.updated_at.desc()).limit(10).all()
        if any(tok in f"{inv.title} {inv.description}".lower() for tok in q_lower.split()[:4])
    ][:3]

    # 2. Retrieved Knowledge (RAG)
    rag_cases = semantic_retrieve(db, query=query, top_k=4, category=category or None)

    # 3. Model Prediction (ML)
    ml_pred = predict_threat(query, category)

    # 4. MITRE ATT&CK Mapping
    mitre_hits = map_text_to_mitre(query)

    # 5. AI-Generated Hypothesis (explicitly separated from verified evidence)
    ai_res = await AIProviderRouter().analyze(
        prompt=f"Threat Hunt & Intelligence Correlation: {query}",
        mode="explain",
        context={
            "verified_evidence": {"scans": matching_scans, "investigations": matching_investigations},
            "retrieved_knowledge": [c["case_id"] for c in rag_cases],
            "model_prediction": ml_pred,
            "mitre_techniques": mitre_hits,
        },
    )

    return {
        "query": query,
        "verified_evidence": {
            "matching_scans": matching_scans,
            "matching_investigations": matching_investigations,
            "open_incidents": db.query(Incident).filter(Incident.status != "resolved").count(),
        },
        "retrieved_knowledge": rag_cases,
        "model_predictions": ml_pred,
        "mitre_mappings": mitre_hits,
        "ai_hypotheses": {
            "provider": ai_res["provider"],
            "is_hypothesis": True,
            "requires_human_review": True,
            "summary": ai_res["analysis"],
        },
        "recommended_defensive_steps": [
            c["recommended_action"] for c in rag_cases[:3]
        ] or ["Collect additional forensic evidence and open an Investigation before containment."],
    }


async def run_autonomous_threat_hunt(db: Session) -> Dict[str, Any]:
    """Scan recent authorized platform telemetry for high-risk patterns and generate hunt hypotheses."""
    high_risk_scans = (
        db.query(ScanRecord)
        .filter(ScanRecord.risk_score >= 50)
        .order_by(ScanRecord.created_at.desc())
        .limit(5)
        .all()
    )
    hunts: List[Dict[str, Any]] = []
    for s in high_risk_scans:
        corr = await run_cyber_brain_correlation(db, f"{s.scan_type} {s.target} {s.summary}")
        hunts.append({
            "scan_id": s.id,
            "target": s.target,
            "risk_score": s.risk_score,
            "severity": s.severity,
            "mitre_mappings": corr["mitre_mappings"],
            "ml_prediction": corr["model_predictions"],
            "rag_citations": [c["case_id"] for c in corr["retrieved_knowledge"]],
            "hypothesis": corr["ai_hypotheses"]["summary"],
            "requires_human_review": True,
        })

    graph = build_security_knowledge_graph(db)
    return {
        "hunts_generated": len(hunts),
        "hunts": hunts,
        "graph_summary": {"nodes": graph["total_nodes"], "edges": graph["total_edges"]},
    }
