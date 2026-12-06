"""AI Cybersecurity Assistant API routes."""
from typing import Any, Dict, Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, Request

from app.api.deps import get_optional_user
from app.core.config import get_settings
from app.core.database import get_database
from app.core.rate_limit import limiter
from app.models.schemas import AssistantChatRequest, AssistantChatResponse, UserPublic
from app.services.ai_assistant import generate_assistant_reply

router = APIRouter(prefix="/assistant", tags=["AI Cybersecurity Assistant"])


@router.get("/status")
async def assistant_status() -> Dict[str, Any]:
    settings = get_settings()
    provider = settings.active_ai_provider
    return {
        "provider": provider,
        "external_ai_connected": provider in ("gemini", "openai"),
        "fallback_ready": True,
    }


@router.post("/chat", response_model=AssistantChatResponse)
@limiter.limit("30/minute")
async def chat_with_assistant(
    request: Request,
    payload: AssistantChatRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_user),
) -> AssistantChatResponse:
    referenced_scan: Optional[Dict[str, Any]] = None
    if payload.scan_id and current_user and ObjectId.is_valid(payload.scan_id):
        db = get_database()
        doc = await db.scans.find_one(
            {"_id": ObjectId(payload.scan_id), "user_id": current_user.id}
        )
        if doc:
            doc["id"] = str(doc.pop("_id"))
            referenced_scan = doc

    return await generate_assistant_reply(payload, referenced_scan)
