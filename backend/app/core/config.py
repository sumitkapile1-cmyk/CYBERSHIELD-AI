from functools import lru_cache
from pathlib import Path
from typing import List
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
ROOT_DIR = BASE_DIR.parent


class Settings(BaseSettings):
    APP_NAME: str = "CYBERSHIELD AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"

    MONGODB_URI: str = "mongodb://127.0.0.1:27017"
    MONGODB_DB_NAME: str = "cybershield_ai"

    # Ephemeral fallback secret for local dev if JWT_SECRET_KEY isn't set in .env
    JWT_SECRET_KEY: str = secrets.token_urlsafe(48)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120

    SEED_ADMIN_EMAIL: str = ""
    SEED_ADMIN_PASSWORD: str = ""

    AI_PROVIDER: str = ""
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"

    GOOGLE_SAFE_BROWSING_API_KEY: str = ""
    VIRUSTOTAL_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=[str(ROOT_DIR / ".env"), str(BASE_DIR / ".env")],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]

    @property
    def safe_browsing_enabled(self) -> bool:
        return bool(self.GOOGLE_SAFE_BROWSING_API_KEY.strip())

    @property
    def virustotal_enabled(self) -> bool:
        return bool(self.VIRUSTOTAL_API_KEY.strip())

    @property
    def active_ai_provider(self) -> str:
        provider = self.AI_PROVIDER.strip().lower()
        if provider == "gemini" and self.GEMINI_API_KEY.strip():
            return "gemini"
        if provider == "openai" and self.OPENAI_API_KEY.strip():
            return "openai"
        if not provider:
            if self.GEMINI_API_KEY.strip():
                return "gemini"
            if self.OPENAI_API_KEY.strip():
                return "openai"
        return "local_fallback"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
