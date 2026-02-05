"""
Application settings using Pydantic Settings.

All configuration is loaded from environment variables with sensible defaults.
Use .env files for local development.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


DataProviderType = Literal["yfinance", "polygon", "alpaca"]


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.

    All settings can be overridden via environment variables.
    Environment variables are case-insensitive.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Server configuration
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False

    # Data Provider selection
    data_provider: DataProviderType = "yfinance"

    # Alpaca configuration
    alpaca_api_key: str = ""
    alpaca_secret_key: str = ""
    alpaca_base_url: str = "https://paper-api.alpaca.markets"

    # Polygon configuration
    polygon_api_key: str = ""

    # Cache configuration
    cache_ttl_seconds: int = 300

    def is_alpaca_configured(self) -> bool:
        """Check if Alpaca credentials are configured."""
        return bool(self.alpaca_api_key and self.alpaca_secret_key)

    def is_polygon_configured(self) -> bool:
        """Check if Polygon credentials are configured."""
        return bool(self.polygon_api_key)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Get cached settings instance (singleton).

    Returns:
        Configured Settings instance
    """
    return Settings()


# Module-level singleton for convenience
settings: Settings = get_settings()
