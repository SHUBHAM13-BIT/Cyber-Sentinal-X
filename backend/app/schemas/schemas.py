"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class UserRegister(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    username: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Phishing ---
class PhishingAnalyzeRequest(BaseModel):
    raw_email: str = Field(min_length=10, max_length=200000)
    sender_domain_override: Optional[str] = Field(default=None, max_length=255)


# --- URL Scanner ---
class UrlScanRequest(BaseModel):
    url: str = Field(min_length=4, max_length=2048)
    authorized: bool = True


# --- Network Intelligence ---
class NetworkAnalyzeRequest(BaseModel):
    target: str = Field(min_length=2, max_length=255)
    ports: Optional[List[int]] = Field(default=None, max_length=25)
    authorized: bool = False


# --- AI Security Assistant ---
class AIAnalyzeRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=10000)
    mode: str = Field(default="explain", pattern=r"^(explain|summarize|remediate|report|chat)$")
    context: Optional[Dict[str, Any]] = None


# --- Investigations ---
class InvestigationCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    description: str = Field(default="", max_length=10000)
    severity: str = Field(default="medium", pattern=r"^(low|medium|high|critical)$")
    assigned_to: str = Field(default="soc-analyst", max_length=100)


class InvestigationUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=255)
    description: Optional[str] = Field(default=None, max_length=10000)
    severity: Optional[str] = Field(default=None, pattern=r"^(low|medium|high|critical)$")
    status: Optional[str] = Field(default=None, pattern=r"^(open|in_progress|contained|closed)$")
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class InvestigationEventCreate(BaseModel):
    event_type: str = Field(default="finding", pattern=r"^(note|finding|evidence|containment|escalation)$")
    description: str = Field(min_length=2, max_length=5000)
    evidence: Optional[Dict[str, Any]] = None


class InvestigationEventOut(BaseModel):
    id: int
    investigation_id: int
    event_type: str
    description: str
    evidence_json: str
    actor: str
    created_at: datetime

    model_config = {"from_attributes": True}


class InvestigationOut(BaseModel):
    id: int
    title: str
    description: str
    severity: str
    status: str
    assigned_to: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    events: List[InvestigationEventOut] = []

    model_config = {"from_attributes": True}


# --- Incidents ---
class IncidentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    category: str = Field(default="intrusion", max_length=64)
    severity: str = Field(default="high", pattern=r"^(low|medium|high|critical)$")
    affected_asset: str = Field(default="", max_length=255)
    containment_notes: str = Field(default="", max_length=5000)
    assigned_to: str = Field(default="soc-responder", max_length=100)


class IncidentUpdate(BaseModel):
    status: Optional[str] = Field(default=None, pattern=r"^(open|in_progress|contained|resolved)$")
    severity: Optional[str] = Field(default=None, pattern=r"^(low|medium|high|critical)$")
    containment_notes: Optional[str] = Field(default=None, max_length=5000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class IncidentOut(BaseModel):
    id: int
    title: str
    category: str
    severity: str
    status: str
    affected_asset: str
    containment_notes: str
    assigned_to: str
    created_by: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Scan Records ---
class ScanRecordOut(BaseModel):
    id: int
    scan_type: str
    target: str
    risk_score: int
    severity: str
    summary: str
    findings_json: str
    ai_analysis: str
    created_by: str
    created_at: datetime

    model_config = {"from_attributes": True}
