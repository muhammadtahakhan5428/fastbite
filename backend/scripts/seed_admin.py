"""Create or update the FastBite admin user from environment variables.

Usage (from the repository root):
    python backend/scripts/seed_admin.py

Reads ADMIN_EMAIL, ADMIN_PASSWORD, and optional ADMIN_NAME from `.env`.
Idempotent: updates the existing admin's password hash and profile.
"""

from __future__ import annotations

import argparse
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))


def seed_admin() -> str:
    from sqlalchemy import func, select

    from app.core.config import get_settings
    from app.db.postgres import get_postgres_session_factory
    from app.models import AdminUser
    from app.services.auth import hash_password

    settings = get_settings()
    email = (settings.admin_email or "").strip().lower()
    password = settings.admin_password_value
    if not email or "@" not in email:
        raise RuntimeError("ADMIN_EMAIL must be set to a valid email address in .env.")
    if not password or len(password) < 8:
        raise RuntimeError("ADMIN_PASSWORD must be set (at least 8 characters) in .env.")

    session = get_postgres_session_factory()()
    try:
        user = session.scalar(
            select(AdminUser).where(func.lower(AdminUser.email) == email)
        )
        if user is None:
            user = AdminUser(
                id=str(uuid.uuid4()),
                email=email,
                name=(settings.admin_name or "FastBite Admin").strip() or "FastBite Admin",
                password_hash=hash_password(password),
                is_active=True,
            )
            session.add(user)
        else:
            user.email = email
            user.name = (settings.admin_name or user.name).strip() or user.name
            user.password_hash = hash_password(password)
            user.is_active = True
        session.commit()
        return email
    finally:
        session.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the FastBite admin account.")
    parser.parse_args()
    email = seed_admin()
    print(f"Admin user ready: {email}")


if __name__ == "__main__":
    main()
