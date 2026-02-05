"""
Data layer module with provider abstraction.

This module provides a clean interface for fetching market data
from multiple providers (YFinance, Polygon, Alpaca) with guaranteed
data normalization.

Example:
    from app.data import get_provider, Timeframe

    provider = get_provider()
    df = await provider.fetch_candles("AAPL", Timeframe.DAY_1)
"""

from __future__ import annotations

from .interfaces import (
    MarketDataProvider,
    ProviderCapabilities,
    Timeframe,
    Period,
    Quote,
    Fundamentals,
    SearchResult,
    NORMALIZED_COLUMNS,
)
from .factory import (
    get_provider,
    get_provider_by_type,
    get_available_providers,
    get_provider_capabilities,
    clear_provider_cache,
    DataSourceType,
)

__all__ = [
    # Interfaces
    "MarketDataProvider",
    "ProviderCapabilities",
    "Timeframe",
    "Period",
    "Quote",
    "Fundamentals",
    "SearchResult",
    "NORMALIZED_COLUMNS",
    # Factory
    "get_provider",
    "get_provider_by_type",
    "get_available_providers",
    "get_provider_capabilities",
    "clear_provider_cache",
    "DataSourceType",
]
