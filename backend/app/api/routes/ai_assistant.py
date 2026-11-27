"""AI Security Assistant API routes."""

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.schemas import AIAnalyzeRequest
from app.services.ai.provider import AIProviderRouter
from app.services.audit import record_audit_event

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
    """Run AI Security Assistant analysis using configured provider or deterministic fallback."""
    result = await AIProviderRouter().analyze(
        prompt=payload.prompt,
        mode=payload.mode,
        context=payload.context,
    )
    ip_addr = request.client.host if request.client else ""
    record_audit_event(
        db,
        actor=current_user.username,
        action="ai.analyze",
        resource_type="ai_assistant",
        details=f"Mode={payload.mode} | Provider={result['provider']}",
        ip_address=ip_addr,
    )
    return result
