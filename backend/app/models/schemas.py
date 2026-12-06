"""Pydantic request and response schemas for CYBERSHIELD AI."""
from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


RiskLevel = Literal["Low", "Medium", "High", "Critical"]
ScanType = Literal["scam_message", "url_scan", "phishing_check"]
UserRole = Literal["user", "admin"]
AnalysisSource = Literal[
    "rule_based_indicators",
    "ml_nlp_classifier",
    "external_threat_intel_api",
    "ai_api_assessment",
    "hybrid_local_engine",
    "inconclusive",
]


# ---------------------------------------------------------------------------
# Auth & User Schemas
# ---------------------------------------------------------------------------
class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=80)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserPublic(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime
    last_login_at: Optional[datetime] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


# ---------------------------------------------------------------------------
# Threat Detection & Scanning Schemas
# ---------------------------------------------------------------------------
class SignalFinding(BaseModel):
    category: str
    title: str
    severity: RiskLevel
    source: AnalysisSource
    detail: str


class ScamMessageRequest(BaseModel):
    channel: Literal["sms", "email", "whatsapp", "other"] = "sms"
    sender_info: Optional[str] = Field(default=None, max_length=200)
    message: str = Field(..., min_length=5, max_length=8000)


class UrlScanRequest(BaseModel):
    url: str = Field(..., min_length=3, max_length=2048)

    @field_validator("url")
    @classmethod
    def strip_url(cls, v: str) -> str:
        return v.strip()


class PhishingCheckRequest(BaseModel):
    domain_or_url: str = Field(..., min_length=3, max_length=2048)
    page_title: Optional[str] = Field(default=None, max_length=300)
    claimed_brand: Optional[str] = Field(default=None, max_length=100)
    asks_for_credentials: bool = False
    asks_for_otp_or_payment: bool = False
    suspicious_form_action: Optional[str] = Field(default=None, max_length=500)


class ScanReportResponse(BaseModel):
    id: Optional[str] = None
    scan_type: ScanType
    target_summary: str
    risk_score: int = Field(..., ge=0, le=100)
    risk_level: RiskLevel
    verdict_label: str
    is_suspicious: bool
    inconclusive_notice: Optional[str] = None
    analysis_sources: List[AnalysisSource]
    external_api_status: Dict[str, str] = Field(default_factory=dict)
    ml_confidence: Optional[float] = None
    findings: List[SignalFinding]
    explanation: str
    recommendations: List[str]
    disclaimer: str
    saved_to_history: bool = False
    created_at: datetime


class PasswordCheckRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=256)


class PasswordCheckResponse(BaseModel):
    strength: Literal["Weak", "Medium", "Strong", "Very Strong"]
    score: int = Field(..., ge=0, le=100)
    entropy_bits: float
    estimated_crack_time: str
    weaknesses: List[str]
    suggestions: List[str]
    privacy_notice: str = (
        "Evaluated in-memory only. Your password was never stored, logged, or added to scan history."
    )


# ---------------------------------------------------------------------------
# AI Cybersecurity Assistant Schemas
# ---------------------------------------------------------------------------
class ChatMessageItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=6000)


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=4000)
    scan_id: Optional[str] = None
    history: List[ChatMessageItem] = Field(default_factory=list, max_length=10)


class AssistantChatResponse(BaseModel):
    reply: str
    provider: str
    is_fallback: bool
    referenced_scan_id: Optional[str] = None
    suggested_actions: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Awareness Center & Quiz Schemas
# ---------------------------------------------------------------------------
class ArticleCreateRequest(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    category: Literal[
        "online_fraud",
        "phishing",
        "safe_browsing",
        "password_security",
        "digital_payments",
    ]
    summary: str = Field(..., min_length=10, max_length=400)
    content: str = Field(..., min_length=30, max_length=12000)
    read_time_minutes: int = Field(default=4, ge=1, le=60)
    key_takeaways: List[str] = Field(default_factory=list)


class ArticleUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=4, max_length=160)
    category: Optional[
        Literal[
            "online_fraud",
            "phishing",
            "safe_browsing",
            "password_security",
            "digital_payments",
        ]
    ] = None
    summary: Optional[str] = Field(default=None, min_length=10, max_length=400)
    content: Optional[str] = Field(default=None, min_length=30, max_length=12000)
    read_time_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    key_takeaways: Optional[List[str]] = None


class QuizSubmissionRequest(BaseModel):
    quiz_id: str
    answers: Dict[str, int]


# ---------------------------------------------------------------------------
# Admin Schemas
# ---------------------------------------------------------------------------
class AdminUserUpdateRequest(BaseModel):
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
