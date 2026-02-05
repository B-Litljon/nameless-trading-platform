"""
API dependencies using the Factory pattern.

This module provides dependency injection for FastAPI routes,
using the data provider factory to get the configured provider.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Any

from app.data import MarketDataProvider, get_provider


@lru_cache
def get_data_provider() -> MarketDataProvider:
    """
    Get the configured data provider (singleton).

    This is the primary entry point for all data access in the API.
    The provider is determined by the DATA_PROVIDER environment variable.

    Returns:
        Configured MarketDataProvider instance
    """
    return get_provider()


def get_provider_info() -> dict[str, Any]:
    """
    Get information about the current provider.

    Returns:
        Dictionary with provider name and capabilities
    """
    provider = get_data_provider()
    caps = provider.capabilities

    return {
        "name": provider.name,
        "capabilities": {
            "supports_realtime": caps.supports_realtime,
            "supports_extended_hours": caps.supports_extended_hours,
            "supports_intraday": caps.supports_intraday,
            "min_timeframe": caps.min_timeframe.value,
            "max_history_days": caps.max_history_days,
            "rate_limit_per_minute": caps.rate_limit_per_minute,
            "requires_auth": caps.requires_auth,
        },
    }
