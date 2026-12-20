from __future__ import annotations

import hashlib
import hmac
import secrets
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

import httpx

IMAGEKIT_UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload"


@dataclass(frozen=True)
class ImageKitAuthPayload:
    token: str
    expire: int
    signature: str
    public_key: str
    url_endpoint: str


class ImageKitUploadError(RuntimeError):
    """Raised when ImageKit rejects or fails an upload request."""


def create_auth_payload(
    *,
    public_key: str,
    private_key: str,
    url_endpoint: str,
    ttl_seconds: int = 1800,
    now: datetime | None = None,
) -> ImageKitAuthPayload:
    current = now or datetime.now(timezone.utc)
    token = secrets.token_hex(16)
    expire = int(current.timestamp()) + ttl_seconds
    signature = hmac.new(
        private_key.encode("utf-8"),
        f"{token}{expire}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return ImageKitAuthPayload(
        token=token,
        expire=expire,
        signature=signature,
        public_key=public_key,
        url_endpoint=url_endpoint,
    )


def upload_file(
    *,
    private_key: str,
    file_name: str,
    content: bytes,
    folder: str,
    mime_type: str | None = None,
    overwrite: bool = True,
    timeout: float = 30.0,
) -> dict[str, Any]:
    if not private_key.strip():
        raise ImageKitUploadError("ImageKit private key is missing.")

    data = {
        "fileName": file_name,
        "folder": folder,
        "useUniqueFileName": "false",
        "overwrite": "true" if overwrite else "false",
    }
    files = {"file": (file_name, content, mime_type or "application/octet-stream")}
    try:
        response = httpx.post(
            IMAGEKIT_UPLOAD_URL,
            auth=(private_key, ""),
            data=data,
            files=files,
            timeout=timeout,
        )
    except httpx.HTTPError as exc:
        raise ImageKitUploadError(f"ImageKit upload request failed: {exc}") from exc

    if response.is_error:
        raise ImageKitUploadError(
            f"ImageKit upload failed with HTTP {response.status_code}: {response.text[:300]}"
        )

    payload = response.json()
    if not isinstance(payload, dict):
        raise ImageKitUploadError("ImageKit returned an unexpected upload response.")
    return payload
