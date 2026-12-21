from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, object]:
    settings = get_settings()
    return {
        "status": "ok",
        "environment": settings.app_env,
        "databaseConfigured": bool(settings.database_url),
        "contactDatabaseConfigured": bool(settings.contact_database_url),
        "imagekitConfigured": bool(
            settings.imagekit_public_key
            and settings.imagekit_private_key_value
            and settings.imagekit_url_endpoint
        ),
        "adminAuthConfigured": bool(settings.jwt_secret_value),
    }
