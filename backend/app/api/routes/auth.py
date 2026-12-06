"""Authentication and user profile API routes."""
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.deps import get_current_user, serialize_user
from app.core.database import get_database
from app.core.rate_limit import limiter
from app.core.security import create_access_token, hash_password, verify_password
from app.models.schemas import (
    PasswordChangeRequest,
    TokenResponse,
    UserLoginRequest,
    UserProfileUpdateRequest,
    UserPublic,
    UserRegisterRequest,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
async def register(request: Request, payload: UserRegisterRequest) -> TokenResponse:
    db = get_database()
    email = payload.email.strip().lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    doc = {
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "is_active": True,
        "created_at": now,
        "last_login_at": now,
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    user = serialize_user(doc)
    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/login", response_model=TokenResponse)
@limiter.limit("30/minute")
async def login(request: Request, payload: UserLoginRequest) -> TokenResponse:
    db = get_database()
    email = payload.email.strip().lower()
    user_doc = await db.users.find_one({"email": email})
    if not user_doc or not verify_password(payload.password, user_doc.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact an administrator.",
        )

    now = datetime.now(timezone.utc)
    await db.users.update_one({"_id": user_doc["_id"]}, {"$set": {"last_login_at": now}})
    user_doc["last_login_at"] = now
    user = serialize_user(user_doc)
    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(access_token=token, user=user)


@router.post("/logout")
async def logout() -> dict:
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserPublic)
async def get_me(current_user: UserPublic = Depends(get_current_user)) -> UserPublic:
    return current_user


@router.patch("/profile", response_model=UserPublic)
async def update_profile(
    payload: UserProfileUpdateRequest,
    current_user: UserPublic = Depends(get_current_user),
) -> UserPublic:
    db = get_database()
    oid = ObjectId(current_user.id)
    await db.users.update_one(
        {"_id": oid},
        {"$set": {"full_name": payload.full_name.strip()}},
    )
    updated = await db.users.find_one({"_id": oid})
    return serialize_user(updated)


@router.post("/change-password")
async def change_password(
    payload: PasswordChangeRequest,
    current_user: UserPublic = Depends(get_current_user),
) -> dict:
    db = get_database()
    oid = ObjectId(current_user.id)
    user_doc = await db.users.find_one({"_id": oid})
    if not user_doc or not verify_password(payload.current_password, user_doc.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    await db.users.update_one(
        {"_id": oid},
        {"$set": {"password_hash": hash_password(payload.new_password)}},
    )
    return {"message": "Password updated successfully."}
