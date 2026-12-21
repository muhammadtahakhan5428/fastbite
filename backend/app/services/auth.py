from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import AdminUser

PBKDF2_ITERATIONS = 600_000
PBKDF2_ALGORITHM = "pbkdf2_sha256"


class AuthError(Exception):
    """Raised when admin credentials or tokens are invalid."""

    def __init__(self, detail: str = "Invalid email or password.") -> None:
        super().__init__(detail)
        self.detail = detail


class AuthConfigurationError(RuntimeError):
    """Raised when admin authentication is not configured."""


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS
    )
    return (
        f"{PBKDF2_ALGORITHM}${PBKDF2_ITERATIONS}"
        f"${_b64url_encode(salt)}${_b64url_encode(digest)}"
    )


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations_text, salt_text, digest_text = stored_hash.split("$", 3)
        if algorithm != PBKDF2_ALGORITHM:
            return False
        iterations = int(iterations_text)
        salt = _b64url_decode(salt_text)
        expected = _b64url_decode(digest_text)
    except (ValueError, TypeError):
        return False

    candidate = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, iterations
    )
    return hmac.compare_digest(candidate, expected)


def _jwt_secret() -> bytes:
    configured = get_settings().jwt_secret_value
    if not configured:
        raise AuthConfigurationError("Admin authentication is not configured.")
    return configured.encode("utf-8")


def create_access_token(user: AdminUser, expires_in: int | None = None) -> tuple[str, int]:
    settings = get_settings()
    lifetime = expires_in if expires_in is not None else settings.jwt_expires_minutes * 60
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    payload = {
        "sub": user.id,
        "email": user.email,
        "iat": now,
        "exp": now + lifetime,
    }
    header_part = _b64url_encode(
        json.dumps(header, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    payload_part = _b64url_encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    )
    signing_input = f"{header_part}.{payload_part}".encode("ascii")
    signature = hmac.new(_jwt_secret(), signing_input, hashlib.sha256).digest()
    return f"{header_part}.{payload_part}.{_b64url_encode(signature)}", lifetime


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        header_part, payload_part, signature_part = token.split(".")
        header = json.loads(_b64url_decode(header_part))
        payload = json.loads(_b64url_decode(payload_part))
        signature = _b64url_decode(signature_part)
    except (ValueError, TypeError, json.JSONDecodeError) as exc:
        raise AuthError("Your admin session is invalid. Please sign in again.") from exc

    if not isinstance(header, dict) or header.get("alg") != "HS256":
        raise AuthError("Your admin session is invalid. Please sign in again.")

    signing_input = f"{header_part}.{payload_part}".encode("ascii")
    expected = hmac.new(_jwt_secret(), signing_input, hashlib.sha256).digest()
    if not hmac.compare_digest(signature, expected):
        raise AuthError("Your admin session is invalid. Please sign in again.")

    if not isinstance(payload, dict):
        raise AuthError("Your admin session is invalid. Please sign in again.")
    expires_at = payload.get("exp")
    subject = payload.get("sub")
    if (
        not isinstance(expires_at, (int, float))
        or not isinstance(subject, str)
        or not subject
        or expires_at <= time.time()
    ):
        raise AuthError("Your admin session has expired. Please sign in again.")
    return payload


def authenticate_admin(session: Session, email: str, password: str) -> AdminUser:
    normalized = email.strip().lower()
    user = session.scalar(
        select(AdminUser).where(func.lower(AdminUser.email) == normalized)
    )
    if user is None or not verify_password(password, user.password_hash):
        raise AuthError("Invalid email or password.")
    if not user.is_active:
        raise AuthError("This admin account is disabled.")
    user.last_login_at = datetime.now(timezone.utc)
    session.commit()
    session.refresh(user)
    return user
