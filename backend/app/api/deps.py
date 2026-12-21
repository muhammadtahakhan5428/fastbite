from __future__ import annotations

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.postgres import get_postgres_session
from app.models import AdminUser
from app.services.auth import AuthConfigurationError, AuthError, decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: Session = Depends(get_postgres_session),
) -> AdminUser:
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise HTTPException(
            status_code=401,
            detail="Sign in to access the admin dashboard.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
    except AuthConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(
            status_code=401,
            detail=exc.detail,
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    user = session.get(AdminUser, payload["sub"])
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="Your admin session is no longer valid. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user
