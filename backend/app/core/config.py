from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "FastBite API"
    app_env: str = "development"
    api_prefix: str = "/api"
    cors_origins: str = "http://localhost:3000"

    database_url: str | None = None
    contact_database_url: str | None = None

    imagekit_public_key: str | None = None
    imagekit_private_key: SecretStr | None = None
    imagekit_url_endpoint: str | None = None
    imagekit_folder: str = "/fastbite/food"

    jwt_secret: SecretStr | None = None
    jwt_expires_minutes: int = 480

    admin_email: str | None = None
    admin_password: SecretStr | None = None
    admin_name: str = "FastBite Admin"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def imagekit_private_key_value(self) -> str | None:
        return self.imagekit_private_key.get_secret_value() if self.imagekit_private_key else None

    @property
    def jwt_secret_value(self) -> str | None:
        if not self.jwt_secret:
            return None
        value = self.jwt_secret.get_secret_value().strip()
        return value or None

    @property
    def admin_password_value(self) -> str | None:
        if not self.admin_password:
            return None
        value = self.admin_password.get_secret_value()
        return value or None


@lru_cache
def get_settings() -> Settings:
    return Settings()
