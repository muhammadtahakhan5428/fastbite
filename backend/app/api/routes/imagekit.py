from fastapi import APIRouter, HTTPException

from app.core.config import get_settings
from app.schemas.imagekit import ImageKitAuthResponse
from app.services.imagekit import create_auth_payload

router = APIRouter(tags=["imagekit"])


@router.get("/imagekit/auth", response_model=ImageKitAuthResponse)
def imagekit_auth() -> ImageKitAuthResponse:
    settings = get_settings()
    private_key = settings.imagekit_private_key_value
    if not (
        settings.imagekit_public_key
        and private_key
        and settings.imagekit_url_endpoint
    ):
        raise HTTPException(
            status_code=503,
            detail=(
                "ImageKit is not configured. Set IMAGEKIT_PUBLIC_KEY, "
                "IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT."
            ),
        )

    payload = create_auth_payload(
        public_key=settings.imagekit_public_key,
        private_key=private_key,
        url_endpoint=settings.imagekit_url_endpoint,
    )
    return ImageKitAuthResponse(
        token=payload.token,
        expire=payload.expire,
        signature=payload.signature,
        public_key=payload.public_key,
        url_endpoint=payload.url_endpoint,
    )
