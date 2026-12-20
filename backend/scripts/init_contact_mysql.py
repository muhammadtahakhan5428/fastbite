"""Create the contact_messages table in the configured MySQL contact database.

Usage (from the repository root, with backend dependencies installed):
    python backend/scripts/init_contact_mysql.py

Requires CONTACT_DATABASE_URL in the environment or repository-root .env.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.db.base import MysqlBase  # noqa: E402
from app.db.postgres import get_mysql_engine  # noqa: E402
from app.models import ContactMessage  # noqa: E402,F401  (registers the table)


def main() -> None:
    engine = get_mysql_engine()
    MysqlBase.metadata.create_all(bind=engine)
    print("Contact database ready: contact_messages table exists.")


if __name__ == "__main__":
    main()
