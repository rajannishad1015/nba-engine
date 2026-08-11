from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "NBA Engine API"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "nba_super_secret_jwt_key_2026_change_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # Database
    DATABASE_URL: str = "postgresql://nba_user:nba_password@localhost:5432/nba_engine"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:8000",
        "http://localhost:8081",  # React Native / Expo
        "*"
    ]

    # Mock vs Real Integrations
    KYC_MOCK_MODE: bool = True
    NOTIFICATION_MOCK_MODE: bool = True
    CAMPAIGN_AUTO_SEND_ENABLED: bool = False

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", case_sensitive=True)


settings = Settings()
