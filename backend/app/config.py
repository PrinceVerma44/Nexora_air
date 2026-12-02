"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central settings for the NEXORA backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    APP_NAME: str = "NEXORA Environmental Intelligence API"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # PostgreSQL in production (e.g., postgresql+psycopg://user:pass@host:5432/db)
    # Local SQLite fallback if PostgreSQL is not provisioned locally.
    DATABASE_URL: str = "sqlite:///./nexora_dev.db"

    # Security
    JWT_SECRET_KEY: str = "dev-only-insecure-secret-change-before-production-32chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"

    # Rate limits
    CONTACT_RATE_LIMIT_MAX: int = 5
    CONTACT_RATE_LIMIT_WINDOW_SECONDS: int = 300
    AUTH_RATE_LIMIT_MAX: int = 10
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 300

    # Admin bootstrap (read from env, never hardcoded)
    BOOTSTRAP_ADMIN_NAME: str = "NEXORA Administrator"
    BOOTSTRAP_ADMIN_EMAIL: str = ""
    BOOTSTRAP_ADMIN_PASSWORD: str = ""

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Normalize Render/Railway style postgres:// URLs for SQLAlchemy + psycopg3."""
        if not value:
            return "sqlite:///./nexora_dev.db"
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+psycopg://", 1)
        if value.startswith("postgresql://") and "+psycopg" not in value:
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        # Allow local file:// usage ("null" origin) only in development when explicitly desired
        if self.APP_ENV == "development" and "null" not in origins:
            origins.append("null")
        return origins

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
