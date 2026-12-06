"""Admin Panel API routes protected by server-side role authorization."""
from collections import Counter
from datetime import datetime, timezone
import re
import time
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import parse_object_id, require_admin, serialize_user
from app.core.config import get_settings
from app.core.database import db_manager, get_database
from app.models.schemas import (
    AdminUserUpdateRequest,
    ArticleCreateRequest,
    ArticleUpdateRequest,
    UserPublic,
)

router = APIRouter(prefix="/admin", tags=["Admin Panel"])


def _slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    return slug or f"article-{int(time.time())}"


@router.get("/overview")
async def admin_overview(admin: UserPublic = Depends(require_admin)) -> Dict[str, Any]:
    db = get_database()
    total_users = await db.users.count_documents({})
    active_users = await db.users.count_documents({"is_active": True})
    total_scans = await db.scans.count_documents({})
    suspicious_scans = await db.scans.count_documents({"is_suspicious": True})
    high_critical = await db.scans.count_documents({"risk_level": {"$in": ["High", "Critical"]}})
    total_articles = await db.articles.count_documents({})
    total_quiz_attempts = await db.quiz_attempts.count_documents({})

    # Compute type and risk breakdowns from scans
    type_counts: Counter = Counter()
    risk_counts: Counter = Counter()
    async for s in db.scans.find({}, {"scan_type": 1, "risk_level": 1}):
        type_counts[s.get("scan_type", "unknown")] += 1
        risk_counts[s.get("risk_level", "Low")] += 1

    return {
        "total_users": total_users,
        "active_users": active_users,
        "total_scans": total_scans,
        "suspicious_scans": suspicious_scans,
        "high_critical_threats": high_critical,
        "total_articles": total_articles,
        "total_quiz_attempts": total_quiz_attempts,
        "scan_type_distribution": [
            {"name": "Scam Message", "count": type_counts.get("scam_message", 0)},
            {"name": "URL Scan", "count": type_counts.get("url_scan", 0)},
            {"name": "Phishing Check", "count": type_counts.get("phishing_check", 0)},
        ],
        "risk_distribution": [
            {"name": lvl, "count": risk_counts.get(lvl, 0)}
            for lvl in ("Low", "Medium", "High", "Critical")
        ],
    }


@router.get("/users")
async def list_registered_users(admin: UserPublic = Depends(require_admin)) -> Dict[str, Any]:
    db = get_database()
    scan_counts: Counter = Counter()
    async for s in db.scans.find({}, {"user_id": 1}):
        if s.get("user_id"):
            scan_counts[s["user_id"]] += 1

    users: List[Dict[str, Any]] = []
    # Explicit projection excludes password_hash so sensitive hashes never leave DB layer
    cursor = db.users.find({}, {"password_hash": 0}).sort("created_at", -1)
    async for doc in cursor:
        safe = serialize_user(doc).model_dump()
        safe["scan_count"] = scan_counts.get(safe["id"], 0)
        users.append(safe)
    return {"items": users, "total": len(users)}


@router.patch("/users/{user_id}")
async def update_user_account(
    user_id: str,
    payload: AdminUserUpdateRequest,
    admin: UserPublic = Depends(require_admin),
) -> Dict[str, Any]:
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot modify their own role or active status here.",
        )
    db = get_database()
    oid = parse_object_id(user_id)
    updates: Dict[str, Any] = {}
    if payload.role is not None:
        updates["role"] = payload.role
    if payload.is_active is not None:
        updates["is_active"] = payload.is_active
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No updates provided.")

    res = await db.users.update_one({"_id": oid}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    doc = await db.users.find_one({"_id": oid}, {"password_hash": 0})
    return serialize_user(doc).model_dump()


@router.post("/articles", status_code=status.HTTP_201_CREATED)
async def create_article(
    payload: ArticleCreateRequest,
    admin: UserPublic = Depends(require_admin),
) -> Dict[str, Any]:
    db = get_database()
    now = datetime.now(timezone.utc)
    base_slug = _slugify(payload.title)
    slug = base_slug
    if await db.articles.find_one({"slug": slug}):
        slug = f"{base_slug}-{int(now.timestamp())}"

    doc = {
        "slug": slug,
        "title": payload.title.strip(),
        "category": payload.category,
        "summary": payload.summary.strip(),
        "content": payload.content.strip(),
        "read_time_minutes": payload.read_time_minutes,
        "key_takeaways": [k.strip() for k in payload.key_takeaways if k.strip()],
        "created_at": now,
        "updated_at": now,
    }
    res = await db.articles.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    return doc


@router.patch("/articles/{article_id}")
async def update_article(
    article_id: str,
    payload: ArticleUpdateRequest,
    admin: UserPublic = Depends(require_admin),
) -> Dict[str, Any]:
    db = get_database()
    oid = parse_object_id(article_id)
    updates = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if not updates:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No updates provided.")
    updates["updated_at"] = datetime.now(timezone.utc)
    res = await db.articles.update_one({"_id": oid}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")
    doc = await db.articles.find_one({"_id": oid})
    doc["id"] = str(doc.pop("_id"))
    return doc


@router.delete("/articles/{article_id}")
async def delete_article(
    article_id: str,
    admin: UserPublic = Depends(require_admin),
) -> Dict[str, str]:
    db = get_database()
    oid = parse_object_id(article_id)
    res = await db.articles.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")
    return {"message": "Article deleted."}


@router.get("/health")
async def system_health_monitor(admin: UserPublic = Depends(require_admin)) -> Dict[str, Any]:
    settings = get_settings()
    db_status = "disconnected"
    db_latency_ms = None
    try:
        if db_manager.client is not None:
            t0 = time.perf_counter()
            await db_manager.client.admin.command("ping")
            db_latency_ms = round((time.perf_counter() - t0) * 1000, 2)
            db_status = "connected"
    except Exception as exc:
        db_status = f"error: {exc}"

    return {
        "api_status": "healthy",
        "environment": settings.ENVIRONMENT,
        "database": {
            "status": db_status,
            "mode": db_manager.mode,
            "latency_ms": db_latency_ms,
        },
        "integrations": {
            "ai_assistant": settings.active_ai_provider,
            "google_safe_browsing": "configured" if settings.safe_browsing_enabled else "not_configured",
            "virustotal": "configured" if settings.virustotal_enabled else "not_configured",
            "ml_scam_classifier": "loaded_ready",
        },
        "timestamp": datetime.now(timezone.utc),
    }
