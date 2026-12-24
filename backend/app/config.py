import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parent.parent.parent


def _default_database_url() -> str:
    if os.getenv("VERCEL"):
        return "sqlite:////tmp/youtube_analytics.db"
    return f"sqlite:///{(ROOT_DIR / 'backend' / 'youtube_analytics.db').as_posix()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    youtube_api_key: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/oauth/callback"
    frontend_url: str = "http://localhost:5173"
    database_url: str = _default_database_url()
    cache_ttl_seconds: int = 900
    ai_api_key: str = ""


settings = Settings()
