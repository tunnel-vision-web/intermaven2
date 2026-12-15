from fastapi import APIRouter, Depends, HTTPException, Request, Response
from datetime import datetime, timedelta, timezone
import hashlib
import logging
import os
import secrets
import httpx

from pydantic import BaseModel
from typing import Optional, List

from config import db
from schemas import (
    UserCreate, UserLogin, UserResponse, TokenResponse,
    ForgotPasswordRequest, ResetPasswordRequest, ChangePasswordRequest,
)
from utils import (
    create_access_token,
    get_current_user,
    serialize_user,
    get_password_hash,
    verify_password,
    get_system_settings,
    get_plan_credits,
    normalize_role,
    deduplicate,
    VALID_NON_ADMIN_ROLES,
    CREATIVE_PERSONAS,
)

router = APIRouter(prefix="/api/auth")
logger = logging.getLogger("intermaven.auth")

RESET_TOKEN_TTL_MINUTES = 60
RESET_COOLDOWN_SECONDS = 60


def _hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


async def _send_password_reset_email(to_email: str, reset_url: str, first_name: str = "") -> None:
    """Send password reset email via Resend if configured; otherwise log for local dev."""
    resend_key = os.getenv("RESEND_API_KEY", "").strip()
    from_email = os.getenv("RESEND_FROM_EMAIL", "Intermaven <noreply@intermaven.io>")
    if not resend_key:
        logger.info("RESEND_API_KEY not set — password reset link for %s: %s", to_email, reset_url)
        return

    greeting = f"Hi {first_name}," if first_name else "Hi,"
    html_body = (
        f"<p>{greeting}</p>"
        "<p>We received a request to reset your Intermaven password. "
        f"<a href=\"{reset_url}\">Click here to reset your password</a> (valid for {RESET_TOKEN_TTL_MINUTES} minutes).</p>"
        "<p>If you didn't request this, you can safely ignore this email.</p>"
    )
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
                json={
                    "from": from_email,
                    "to": [to_email],
                    "subject": "Reset your Intermaven password",
                    "html": html_body,
                },
            )
            if resp.status_code >= 400:
                logger.warning("Resend password reset email failed (%s): %s", resp.status_code, resp.text)
    except Exception as exc:
        logger.warning("Failed to send password reset email via Resend: %s", exc)


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate, request: Request, response: Response):
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable. Check MONGO_URL and Atlas IP whitelist.")
    
    settings = get_system_settings()
    if not settings.get("registrations_open", True):
        raise HTTPException(status_code=403, detail="Registration is temporarily closed.")

    existing_user = db.users.find_one({"email": user_data.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    hashed_password = get_password_hash(user_data.password)
    default_persona = "creator" if user_data.portal == "music" else "founder"

    raw_roles = list(user_data.roles or [])
    if not raw_roles:
        if user_data.persona:
            raw_roles.append(user_data.persona)
        if user_data.secondary_personas:
            raw_roles.extend(user_data.secondary_personas)

    normalized_roles = deduplicate([
        r for r in (normalize_role(str(item)) for item in raw_roles)
        if r and r != "admin" and r in VALID_NON_ADMIN_ROLES
    ])
    if not normalized_roles:
        normalized_roles = [default_persona]

    resolved_persona = normalized_roles[0]
    resolved_portal = user_data.portal or ("music" if resolved_persona in CREATIVE_PERSONAS else "business")

    new_user = {
        "email": user_data.email.lower().strip(),
        "password": hashed_password,
        "first_name": (user_data.first_name or "").strip(),
        "last_name": (user_data.last_name or "").strip(),
        "phone": (user_data.phone or "").strip(),
        "plan": "free",
        "credits": get_plan_credits("free"),
        "apps": ["brandkit", "musicbio", "social", "syncpitch", "bizpitch"],
        "portal": resolved_portal,
        "persona": resolved_persona,
        "secondary_personas": normalized_roles[1:],
        "role": resolved_persona,
        "roles": normalized_roles,
        "is_admin": False,
        "admin_role": None,
        "brand_name": "",
        "bio": "",
        "channels": {"email": True, "whatsapp": True, "sms": False, "push": False},
        "ai_runs": 0,
        "terms_accepted": bool(user_data.terms_accepted),
        "privacy_accepted": bool(user_data.privacy_accepted),
        "refund_accepted": bool(user_data.refund_accepted),
        "legal_consent_at": datetime.now(timezone.utc),
        "created_at": datetime.now(timezone.utc),
    }

    result = db.users.insert_one(new_user)
    new_user["_id"] = result.inserted_id

    access_token = create_access_token(data={"sub": str(result.inserted_id)})

    db.notifications.insert_one({
        "user_id": result.inserted_id,
        "icon": "🎉",
        "title": "Welcome to Intermaven!",
        "text": "Your account is set up. Start exploring your tools.",
        "read": False,
        "created_at": datetime.now(timezone.utc)
    })

    cookie_domain = os.getenv("COOKIE_DOMAIN", ".tunemavens.com")
    host = request.headers.get("host", "")
    if "localhost" in host or "127.0.0.1" in host:
        cookie_domain = None

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        max_age=15 * 24 * 60 * 60,
        domain=cookie_domain,
        samesite="lax",
        secure=True if cookie_domain else False
    )

    return TokenResponse(
        access_token=access_token,
        user=UserResponse(**serialize_user(new_user))
    )


@router.post("/login", response_model=TokenResponse)
async def login(user_data: UserLogin, request: Request, response: Response):
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable. Check MONGO_URL and Atlas IP whitelist.")

    user = db.users.find_one({"email": user_data.email.lower().strip()})
    stored_hash = (user.get("password") or user.get("password_hash")) if user else None
    if not user or not stored_hash or not verify_password(user_data.password, stored_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    db.users.update_one({"_id": user["_id"]}, {"$unset": {"logged_out_at": ""}})
    access_token = create_access_token(data={"sub": str(user["_id"])})

    cookie_domain = os.getenv("COOKIE_DOMAIN", ".tunemavens.com")
    host = request.headers.get("host", "")
    if "localhost" in host or "127.0.0.1" in host:
        cookie_domain = None

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        max_age=15 * 24 * 60 * 60,
        domain=cookie_domain,
        samesite="lax",
        secure=True if cookie_domain else False
    )

    return TokenResponse(
        access_token=access_token,
        user=UserResponse(**serialize_user(user))
    )


@router.post("/logout")
async def logout(request: Request, response: Response):
    # Server-side session revocation if a valid token/cookie was presented
    try:
        token = request.cookies.get("access_token")
        if not token:
            auth_header = request.headers.get("Authorization", "")
            if auth_header.startswith("Bearer "):
                token = auth_header.split(" ", 1)[1]
        if token and db is not None:
            from jose import jwt
            from bson import ObjectId
            from config import JWT_SECRET, JWT_ALGORITHM
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
            user_id = payload.get("sub")
            if user_id:
                db.users.update_one(
                    {"_id": ObjectId(user_id)},
                    {"$set": {"logged_out_at": datetime.now(timezone.utc)}},
                )
                db.oauth_codes.delete_many({"user_id": ObjectId(user_id)})
    except Exception:
        pass

    cookie_domain = os.getenv("COOKIE_DOMAIN", ".tunemavens.com")
    host = request.headers.get("host", "")
    is_local = "localhost" in host or "127.0.0.1" in host
    domains_to_clear = {None}
    if not is_local:
        if cookie_domain:
            domains_to_clear.add(cookie_domain)
        domains_to_clear.add(".intermaven.io")
        domains_to_clear.add(".tunemavens.com")

    for dom in domains_to_clear:
        response.delete_cookie(
            key="access_token",
            domain=dom,
            path="/",
            httponly=True,
            samesite="lax",
            secure=True if dom else False,
        )
    return {"success": True, "message": "Logged out successfully"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**serialize_user(current_user))


@router.post("/forgot-password")
async def forgot_password(payload: ForgotPasswordRequest, request: Request):
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    email = payload.email.lower().strip()
    generic_response = {
        "success": True,
        "message": "If an account with that email exists, a password reset link has been sent.",
    }

    user = db.users.find_one({"email": email})
    if not user:
        return generic_response

    now = datetime.now(timezone.utc)
    recent_cutoff = now - timedelta(seconds=RESET_COOLDOWN_SECONDS)
    recent_request = db.password_resets.find_one({
        "user_id": user["_id"],
        "created_at": {"$gte": recent_cutoff},
    })
    if recent_request:
        return generic_response

    # Invalidate any prior unused tokens for this user
    db.password_resets.update_many(
        {"user_id": user["_id"], "used": False},
        {"$set": {"used": True, "invalidated_at": now}},
    )

    raw_token = secrets.token_urlsafe(32)
    db.password_resets.insert_one({
        "user_id": user["_id"],
        "email": email,
        "token_hash": _hash_reset_token(raw_token),
        "used": False,
        "created_at": now,
        "expires_at": now + timedelta(minutes=RESET_TOKEN_TTL_MINUTES),
    })

    frontend_origin = request.headers.get("origin") or os.getenv("FRONTEND_URL", "https://intermaven.io")
    reset_url = f"{frontend_origin.rstrip('/')}/auth?mode=reset&token={raw_token}"
    await _send_password_reset_email(email, reset_url, user.get("first_name", ""))
    return generic_response


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest):
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    now = datetime.now(timezone.utc)
    token_doc = db.password_resets.find_one({
        "token_hash": _hash_reset_token(payload.token),
        "used": False,
    })
    if not token_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")

    expires_at = token_doc.get("expires_at")
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if not expires_at or expires_at < now:
        db.password_resets.update_one({"_id": token_doc["_id"]}, {"$set": {"used": True}})
        raise HTTPException(status_code=400, detail="Reset token has expired. Please request a new one.")

    new_hash = get_password_hash(payload.new_password)
    target_user = db.users.find_one({"_id": token_doc["user_id"]})
    update_fields = {"password": new_hash, "updated_at": now}
    if target_user and "password_hash" in target_user:
        update_fields["password_hash"] = new_hash

    db.users.update_one(
        {"_id": token_doc["user_id"]},
        {"$set": update_fields},
    )
    db.password_resets.update_one(
        {"_id": token_doc["_id"]},
        {"$set": {"used": True, "used_at": now}},
    )
    return {"success": True, "message": "Password has been reset. You can now sign in."}


@router.post("/change-password")
async def change_password(payload: ChangePasswordRequest, current_user: dict = Depends(get_current_user)):
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    stored_hash = current_user.get("password") or current_user.get("password_hash")
    if not stored_hash or not verify_password(payload.current_password, stored_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    new_hash = get_password_hash(payload.new_password)
    update_fields = {"password": new_hash, "updated_at": datetime.now(timezone.utc)}
    if "password_hash" in current_user:
        update_fields["password_hash"] = new_hash

    db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": update_fields},
    )
    return {"success": True, "message": "Password updated successfully."}


class OnboardRolesRequest(BaseModel):
    roles: List[str]
    activate_role: Optional[str] = None
    brand_name: Optional[str] = None


@router.post("/onboard-roles")
async def onboard_roles(payload: OnboardRolesRequest, current_user: dict = Depends(get_current_user)):
    """Confirm and append secondary personas to the authenticated user's onboarded roles."""
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    validated_new: List[str] = []
    for raw_r in payload.roles or []:
        raw_clean = str(raw_r or "").strip().lower()
        norm = normalize_role(raw_clean)
        if raw_clean in ("admin", "super_admin") or norm == "admin":
            raise HTTPException(status_code=403, detail="Cannot onboard to admin role.")
        if norm not in VALID_NON_ADMIN_ROLES:
            raise HTTPException(status_code=400, detail=f"Invalid persona role '{raw_r}'")
        validated_new.append(norm)

    existing_raw = list(current_user.get("roles") or [current_user.get("role") or current_user.get("persona") or "creator"])
    existing_norm = [
        "admin" if str(r).strip().lower() in ("admin", "super_admin") else normalize_role(str(r))
        for r in existing_raw
        if str(r).strip()
    ]
    merged_roles = deduplicate(existing_norm + validated_new)

    update_fields: dict = {
        "roles": merged_roles,
        "secondary_personas": [r for r in merged_roles if r not in ("admin", current_user.get("role"))],
        "updated_at": datetime.now(timezone.utc),
    }

    if payload.activate_role is not None and payload.activate_role.strip():
        act_raw = payload.activate_role.strip().lower()
        act_norm = normalize_role(act_raw)
        if act_raw in ("admin", "super_admin") or act_norm == "admin":
            raise HTTPException(status_code=403, detail="Cannot activate admin role via onboarding.")
        if act_norm not in VALID_NON_ADMIN_ROLES:
            raise HTTPException(status_code=400, detail=f"Invalid activate_role '{payload.activate_role}'")
        if act_norm not in merged_roles:
            merged_roles = deduplicate(merged_roles + [act_norm])
            update_fields["roles"] = merged_roles
        update_fields["role"] = act_norm
        update_fields["persona"] = act_norm
        update_fields["portal"] = "music" if act_norm in CREATIVE_PERSONAS else "business"
        update_fields["secondary_personas"] = [r for r in merged_roles if r not in ("admin", act_norm)]

    if payload.brand_name is not None and payload.brand_name.strip():
        update_fields["brand_name"] = payload.brand_name.strip()

    db.users.update_one({"_id": current_user["_id"]}, {"$set": update_fields})
    updated_user = db.users.find_one({"_id": current_user["_id"]}) or {**current_user, **update_fields}
    return {"ok": True, "user": serialize_user(updated_user)}
