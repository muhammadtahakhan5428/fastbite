"""Upload local FastBite food assets to ImageKit and update catalog image URLs.

Usage (from the repository root, with backend dependencies installed):
    python backend/scripts/upload_images_to_imagekit.py

Requires DATABASE_URL plus IMAGEKIT_PRIVATE_KEY, IMAGEKIT_PUBLIC_KEY, and
IMAGEKIT_URL_ENDPOINT in the environment or repository-root .env.

The script is idempotent: menu items that already point at the configured
ImageKit endpoint are skipped on reruns, and uploads use deterministic file
names with overwrite enabled.
"""

from __future__ import annotations

import argparse
import mimetypes
import os
import sys
from collections.abc import Callable
from pathlib import Path
from typing import Any

BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.models import MenuItem  # noqa: E402
from app.services.imagekit import upload_file  # noqa: E402

Uploader = Callable[..., dict[str, Any]]


def _mime_type(path: Path) -> str:
    guessed, _encoding = mimetypes.guess_type(path.name)
    if guessed:
        return guessed
    if path.suffix.lower() == ".svg":
        return "image/svg+xml"
    return "application/octet-stream"


def upload_catalog_images(
    session: Session,
    *,
    private_key: str,
    url_endpoint: str,
    folder: str,
    uploader: Uploader = upload_file,
    public_root: Path | None = None,
) -> dict[str, int]:
    root = public_root or (REPO_ROOT / "public")
    prefix = url_endpoint.rstrip("/") + "/"
    items = list(session.scalars(select(MenuItem).order_by(MenuItem.id)))

    stats = {
        "menu_items": len(items),
        "already_remote_items": 0,
        "skipped_external_items": 0,
        "uploaded_files": 0,
        "updated_items": 0,
        "missing_files": 0,
    }

    local_groups: dict[str, list[MenuItem]] = {}
    for item in items:
        if item.image_url.startswith(prefix):
            stats["already_remote_items"] += 1
        elif item.image_url.startswith(("http://", "https://")):
            stats["skipped_external_items"] += 1
        else:
            local_groups.setdefault(item.image_url, []).append(item)

    for image_url in sorted(local_groups):
        group = local_groups[image_url]
        relative = image_url.lstrip("/")
        local_path = root / relative
        if not local_path.is_file():
            stats["missing_files"] += 1
            print(f"Warning: local image not found, skipping: {local_path}")
            continue

        content = local_path.read_bytes()
        result = uploader(
            private_key=private_key,
            file_name=local_path.name,
            content=content,
            folder=folder,
            mime_type=_mime_type(local_path),
        )
        remote_url = result.get("url")
        if not remote_url:
            file_path = str(result.get("filePath") or "").lstrip("/")
            if not file_path:
                print(f"Warning: ImageKit returned no URL for {local_path.name}, skipping.")
                stats["missing_files"] += 1
                continue
            remote_url = f"{prefix}{file_path}"

        for item in group:
            item.image_url = str(remote_url)
        session.commit()
        stats["uploaded_files"] += 1
        stats["updated_items"] += len(group)
        print(f"Uploaded {local_path.name} -> {remote_url} ({len(group)} menu items)")

    return stats


def main() -> None:
    parser = argparse.ArgumentParser(description="Upload FastBite menu images to ImageKit.")
    parser.add_argument(
        "--database-url",
        default=None,
        help="Override DATABASE_URL for this run.",
    )
    args = parser.parse_args()

    if args.database_url:
        os.environ["DATABASE_URL"] = args.database_url

    from app.core.config import get_settings
    from app.db.postgres import get_postgres_session_factory

    settings = get_settings()
    if not (
        settings.imagekit_private_key_value
        and settings.imagekit_public_key
        and settings.imagekit_url_endpoint
    ):
        raise SystemExit(
            "ImageKit is not configured. Set IMAGEKIT_PRIVATE_KEY, "
            "IMAGEKIT_PUBLIC_KEY, and IMAGEKIT_URL_ENDPOINT."
        )

    session = get_postgres_session_factory()()
    try:
        stats = upload_catalog_images(
            session,
            private_key=settings.imagekit_private_key_value,
            url_endpoint=settings.imagekit_url_endpoint,
            folder=settings.imagekit_folder,
        )
    finally:
        session.close()

    print("ImageKit catalog upload complete:")
    for key, value in stats.items():
        print(f"  {key}: {value}")


if __name__ == "__main__":
    main()
