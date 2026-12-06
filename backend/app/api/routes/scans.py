"""Threat scanning, password checking (non-persisted), scan history, and dashboard analytics routes."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.api.deps import get_current_user, get_optional_user, parse_object_id
from app.core.database import get_database
from app.core.rate_limit import limiter
from app.models.schemas import (
    PasswordCheckRequest,
    PasswordCheckResponse,
    PhishingCheckRequest,
    ScanReportResponse,
    ScamMessageRequest,
    UrlScanRequest,
    UserPublic,
)
from app.services.password_checker import evaluate_password
from app.services.phishing_detector import analyze_phishing_indicators
from app.services.scam_detector import scam_analyzer
from app.services.url_scanner import scan_url

router = APIRouter(prefix="/scans", tags=["Threat Scanning & Analytics"])


async def _persist_scan_if_authenticated(
    report: ScanReportResponse,
    user: Optional[UserPublic],
) -> ScanReportResponse:
    if not user:
        return report
    db = get_database()
    doc = report.model_dump()
    doc.pop("id", None)
    doc["user_id"] = user.id
    doc["saved_to_history"] = True
    res = await db.scans.insert_one(doc)
    report.id = str(res.inserted_id)
    report.saved_to_history = True
    return report


def _doc_to_scan_summary(doc: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    return out


@router.post("/scam-message", response_model=ScanReportResponse)
@limiter.limit("45/minute")
async def scan_scam_message(
    request: Request,
    payload: ScamMessageRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_user),
) -> ScanReportResponse:
    report = scam_analyzer.analyze(payload)
    return await _persist_scan_if_authenticated(report, current_user)


@router.post("/url", response_model=ScanReportResponse)
@limiter.limit("45/minute")
async def scan_target_url(
    request: Request,
    payload: UrlScanRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_user),
) -> ScanReportResponse:
    try:
        report = await scan_url(payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    return await _persist_scan_if_authenticated(report, current_user)


@router.post("/phishing", response_model=ScanReportResponse)
@limiter.limit("45/minute")
async def detect_phishing(
    request: Request,
    payload: PhishingCheckRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_user),
) -> ScanReportResponse:
    try:
        report = analyze_phishing_indicators(payload)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc))
    return await _persist_scan_if_authenticated(report, current_user)


@router.post("/password-check", response_model=PasswordCheckResponse)
@limiter.limit("60/minute")
async def check_password_strength(
    request: Request,
    payload: PasswordCheckRequest,
) -> PasswordCheckResponse:
    """Stateless in-memory evaluation. Never stored, logged, or added to scan history."""
    return evaluate_password(payload.password)


@router.get("/history")
async def list_scan_history(
    scan_type: Optional[str] = Query(default=None),
    risk_level: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: UserPublic = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_database()
    query: Dict[str, Any] = {"user_id": current_user.id}
    if scan_type:
        query["scan_type"] = scan_type
    if risk_level:
        query["risk_level"] = risk_level

    cursor = db.scans.find(query).sort("created_at", -1).limit(limit)
    items = [_doc_to_scan_summary(doc) async for doc in cursor]
    return {"items": items, "total": len(items)}


@router.get("/history/{scan_id}")
async def get_scan_detail(
    scan_id: str,
    current_user: UserPublic = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_database()
    oid = parse_object_id(scan_id)
    doc = await db.scans.find_one({"_id": oid, "user_id": current_user.id})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan report not found.")
    return _doc_to_scan_summary(doc)


@router.delete("/history/{scan_id}")
async def delete_scan_report(
    scan_id: str,
    current_user: UserPublic = Depends(get_current_user),
) -> Dict[str, str]:
    db = get_database()
    oid = parse_object_id(scan_id)
    res = await db.scans.delete_one({"_id": oid, "user_id": current_user.id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Scan report not found.")
    return {"message": "Scan report deleted."}


@router.get("/dashboard-stats")
async def get_user_dashboard_stats(
    current_user: UserPublic = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_database()
    cursor = db.scans.find({"user_id": current_user.id}).sort("created_at", -1)
    scans: List[Dict[str, Any]] = [_doc_to_scan_summary(doc) async for doc in cursor]

    total_scans = len(scans)
    suspicious_messages = sum(1 for s in scans if s.get("scan_type") == "scam_message" and s.get("is_suspicious"))
    suspicious_urls = sum(
        1 for s in scans if s.get("scan_type") in ("url_scan", "phishing_check") and s.get("is_suspicious")
    )
    high_risk_threats = sum(1 for s in scans if s.get("risk_level") in ("High", "Critical"))

    risk_counts = Counter(s.get("risk_level", "Low") for s in scans)
    type_counts = Counter(s.get("scan_type", "unknown") for s in scans)

    # Build 7-day trend from real scan timestamps
    today = datetime.now(timezone.utc).date()
    day_buckets: Dict[str, Dict[str, int]] = {}
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        day_buckets[d.isoformat()] = {"date": d.strftime("%b %d"), "total": 0, "threats": 0}

    for s in scans:
        created = s.get("created_at")
        if isinstance(created, datetime):
            key = created.date().isoformat()
            if key in day_buckets:
                day_buckets[key]["total"] += 1
                if s.get("is_suspicious"):
                    day_buckets[key]["threats"] += 1

    # Tailored security recommendations based on actual scan history
    recommendations: List[str] = []
    if high_risk_threats > 0:
        recommendations.append(
            f"You encountered {high_risk_threats} high-risk or critical threat(s). Verify no credentials or OTPs were entered and enable MFA on key accounts."
        )
    if suspicious_messages > 0:
        recommendations.append(
            "Block repeat scam senders and report phishing SMS/emails directly inside your messaging client."
        )
    if suspicious_urls > 0:
        recommendations.append(
            "Use browser bookmarks for banking and shopping rather than clicking links from messages."
        )
    if total_scans == 0:
        recommendations.append(
            "Start by scanning a suspicious message, inspecting an unfamiliar URL, or testing your password hygiene locally."
        )
    recommendations.append(
        "Complete the Cybersecurity Awareness Quiz to sharpen your ability to spot social engineering."
    )

    quiz_attempts_count = await db.quiz_attempts.count_documents({"user_id": current_user.id})

    return {
        "total_scans": total_scans,
        "suspicious_messages": suspicious_messages,
        "suspicious_urls": suspicious_urls,
        "high_risk_threats": high_risk_threats,
        "quiz_attempts": quiz_attempts_count,
        "risk_distribution": [
            {"name": level, "value": risk_counts.get(level, 0)}
            for level in ("Low", "Medium", "High", "Critical")
        ],
        "scan_type_breakdown": [
            {"name": "Scam Messages", "type": "scam_message", "count": type_counts.get("scam_message", 0)},
            {"name": "URL Scans", "type": "url_scan", "count": type_counts.get("url_scan", 0)},
            {"name": "Phishing Checks", "type": "phishing_check", "count": type_counts.get("phishing_check", 0)},
        ],
        "activity_timeline": list(day_buckets.values()),
        "recent_scans": scans[:6],
        "recommendations": recommendations,
    }


@router.get("/public-stats")
async def get_public_platform_stats() -> Dict[str, Any]:
    """Aggregate platform statistics derived strictly from live MongoDB records."""
    db = get_database()
    total_scans = await db.scans.count_documents({})
    suspicious_detected = await db.scans.count_documents({"is_suspicious": True})
    critical_threats = await db.scans.count_documents({"risk_level": {"$in": ["High", "Critical"]}})
    articles_count = await db.articles.count_documents({})
    registered_users = await db.users.count_documents({})
    return {
        "total_scans": total_scans,
        "suspicious_detected": suspicious_detected,
        "high_risk_threats": critical_threats,
        "articles_count": articles_count,
        "registered_users": registered_users,
    }
