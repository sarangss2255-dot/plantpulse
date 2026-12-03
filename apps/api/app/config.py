"""Application settings loaded from the environment."""

from functools import cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration; PP_-prefixed env vars override the defaults."""

    model_config = SettingsConfigDict(env_prefix="PP_")

    database_url: str = "postgresql+psycopg://plantpulse:plantpulse@localhost:5432/plantpulse"


@cache
def get_settings() -> Settings:
    """Return the process-wide settings instance (cached after first call)."""
    return Settings()
