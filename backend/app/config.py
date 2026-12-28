import base64
import hashlib
import logging
import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)
_DEFAULT_DEV_SECRET = "devtrace-local-dev-secret-key-change-in-production-32b"


class Settings(BaseSettings):
    APP_NAME: str = "DevTrace"
    APP_TAGLINE: str = "BUILD · TRACK · SHIP"
    APP_ENV: str = "development"
    DATA_DIR: str = ""

    JWT_SECRET_KEY: str = _DEFAULT_DEV_SECRET
    JWT_ALGORITHM: str = "HS256"
    SESSION_EXPIRE_HOURS: int = 24
    REMEMBER_ME_EXPIRE_DAYS: int = 30

    ENCRYPTION_KEY: str = ""
    SESSION_COOKIE_NAME: str = "devtrace_session"
    SESSION_COOKIE_SECURE: bool = False

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    GITHUB_API_BASE_URL: str = "https://api.github.com"
    SEED_DEMO_ON_SIGNUP: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def fernet_key(self) -> bytes:
        if self.ENCRYPTION_KEY:
            try:
                decoded = base64.urlsafe_b64decode(self.ENCRYPTION_KEY.encode("utf-8"))
                if len(decoded) == 32:
                    return self.ENCRYPTION_KEY.encode("utf-8")
            except Exception:
                pass
        digest = hashlib.sha256(self.JWT_SECRET_KEY.encode("utf-8")).digest()
        return base64.urlsafe_b64encode(digest)

    @property
    def resolved_data_dir(self) -> Path:
        if self.DATA_DIR:
            return Path(self.DATA_DIR).resolve()
        backend_data = Path("backend/data")
        if backend_data.exists():
            return backend_data.resolve()
        if Path("data").exists():
            return Path("data").resolve()
        return (Path(__file__).resolve().parent.parent / "data").resolve()


settings = Settings()

if settings.APP_ENV.lower() == "production" and settings.JWT_SECRET_KEY == _DEFAULT_DEV_SECRET:
    logger.warning(
        "SECURITY WARNING: Default JWT_SECRET_KEY is in use with APP_ENV=production. "
        "Set strong JWT_SECRET_KEY and ENCRYPTION_KEY values in backend/.env."
    )
