"""Cybersecurity Awareness Center & Interactive Quiz API routes."""
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_current_user, get_optional_user
from app.core.database import get_database
from app.models.schemas import QuizSubmissionRequest, UserPublic

router = APIRouter(prefix="/awareness", tags=["Cybersecurity Awareness & Quiz"])


def _serialize_article(doc: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(doc)
    out["id"] = str(out.pop("_id"))
    return out


@router.get("/articles")
async def list_articles(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    db = get_database()
    query: Dict[str, Any] = {}
    if category and category != "all":
        query["category"] = category
    if search:
        query["$or"] = [
            {"title": {"$regex": search.strip(), "$options": "i"}},
            {"summary": {"$regex": search.strip(), "$options": "i"}},
        ]
    cursor = db.articles.find(query).sort("created_at", -1)
    items = [_serialize_article(doc) async for doc in cursor]
    return {"items": items, "total": len(items)}


@router.get("/articles/{slug}")
async def get_article_by_slug(slug: str) -> Dict[str, Any]:
    db = get_database()
    doc = await db.articles.find_one({"slug": slug})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")
    return _serialize_article(doc)


@router.get("/quizzes")
async def list_quizzes() -> Dict[str, Any]:
    db = get_database()
    cursor = db.quizzes.find({})
    quizzes: List[Dict[str, Any]] = []
    async for q in cursor:
        safe_questions = [
            {
                "id": item["id"],
                "prompt": item["prompt"],
                "options": item["options"],
            }
            for item in q.get("questions", [])
        ]
        quizzes.append(
            {
                "id": q["id"],
                "title": q["title"],
                "description": q["description"],
                "questions": safe_questions,
            }
        )
    return {"items": quizzes}


@router.post("/quizzes/submit")
async def submit_quiz(
    payload: QuizSubmissionRequest,
    current_user: Optional[UserPublic] = Depends(get_optional_user),
) -> Dict[str, Any]:
    db = get_database()
    quiz = await db.quizzes.find_one({"id": payload.quiz_id})
    if not quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz not found.")

    questions = quiz.get("questions", [])
    total = len(questions)
    correct_count = 0
    results = []

    for q in questions:
        qid = q["id"]
        selected = payload.answers.get(qid)
        correct_idx = q["correct_index"]
        is_correct = selected == correct_idx
        if is_correct:
            correct_count += 1
        results.append(
            {
                "question_id": qid,
                "prompt": q["prompt"],
                "selected_index": selected,
                "correct_index": correct_idx,
                "is_correct": is_correct,
                "explanation": q["explanation"],
            }
        )

    score_percent = round((correct_count / total) * 100) if total > 0 else 0
    if score_percent >= 85:
        feedback = "Cyber Defender! You demonstrated strong awareness against phishing, scams, and payment fraud."
    elif score_percent >= 60:
        feedback = "Good foundation! Review the missed explanations to eliminate subtle social-engineering blind spots."
    else:
        feedback = "Needs reinforcement. Explore the Cybersecurity Awareness Center articles before retaking."

    attempt_doc = {
        "quiz_id": quiz["id"],
        "quiz_title": quiz["title"],
        "score": correct_count,
        "total_questions": total,
        "score_percent": score_percent,
        "created_at": datetime.now(timezone.utc),
    }

    if current_user:
        await db.quiz_attempts.insert_one({**attempt_doc, "user_id": current_user.id})

    return {
        **attempt_doc,
        "feedback": feedback,
        "results": results,
        "saved": bool(current_user),
    }


@router.get("/quiz-attempts")
async def list_my_quiz_attempts(
    current_user: UserPublic = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_database()
    cursor = db.quiz_attempts.find({"user_id": current_user.id}).sort("created_at", -1).limit(20)
    items = []
    async for doc in cursor:
        items.append(
            {
                "id": str(doc["_id"]),
                "quiz_id": doc["quiz_id"],
                "quiz_title": doc["quiz_title"],
                "score": doc["score"],
                "total_questions": doc["total_questions"],
                "score_percent": doc["score_percent"],
                "created_at": doc["created_at"],
            }
        )
    return {"items": items}
