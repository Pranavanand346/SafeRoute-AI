"""Application configuration using pydantic-settings."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "SafeRoute AI Backend"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "dev-secret-key-change-in-production-min-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    DATABASE_URL: str = "sqlite:///./saferoute_dev.db"
    OSRM_BASE_URL: str = "https://router.project-osrm.org"
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com/v1"
    S3_ENDPOINT_URL: str = ""
    S3_REGION: str = "ap-southeast-1"
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_BUCKET: str = "hazard-photos"
    TOMTOM_API_KEY: str = ""
    ML_ARTIFACTS_DIR: str = str(
        Path(__file__).resolve().parents[3] / "ml" / "artifacts"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
