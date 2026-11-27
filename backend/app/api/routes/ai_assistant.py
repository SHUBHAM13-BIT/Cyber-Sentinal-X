"""AI Security Assistant API routes with RAG Knowledge Retrieval."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.schemas import AIAnalyzeRequest
from app.services.ai.provider import AIProviderRouter
from app.services.audit import record_audit_event
from app.services.knowledge.rag_engine import semantic_retrieve

router = APIRouter(prefix="/ai", tags=["AI Security Assistant"])


@router.get("/status")
def get_ai_status(_current_user: User = Depends(get_current_user)):
    """Return active AI provider and fallback configuration."""
    return AIProviderRouter().provider_status()


@router.post("/analyze")
async def analyze_with_ai(
    payload: AIAnalyzeRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve relevant verified RAG cases, then run AI Security Assistant analysis."""
    citations = semantic_retrieve(db, query=payload.prompt, top_k=3)
    enriched_context = dict(payload.context or {})
    if citations:
        enriched_context["retrieved_knowledge_cases"] = [
            {
                "case_id": c["case_id"],
                "category": c["category"],
                "severity": c["severity"],
                "similarity": c["similarity"],
                "explanation": c["technical_explanation"],
                "recommended_action": c["recommended_action"],
                "source": c["source_reference"],
            }
            for c in citations
        ]

    result = await AIProviderRouter().analyze(
        prompt=payload.prompt,
        mode=payload.mode,
        context=enriched_context,
    )

    if citations:
        citation_lines = "\n".join(
            f"- [{c['case_id']}] ({c['category']}, sim={c['similarity']}) — {c['source_reference']}"
            for c in citations
        )
        result["analysis"] = f"{result['analysis']}\n\n**RAG Knowledge Citations**\n{citation_lines}"
    result["citations"] = citations

    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="ai.analyze",
        resource_type="ai_assistant",
        details=f"Mode={payload.mode} | Provider={result['provider']} | Citations={len(citations)}",
        ip_address=ip_addr,
    )
    return result
