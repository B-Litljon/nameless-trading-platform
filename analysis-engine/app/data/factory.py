"""
Data provider factory.

This module implements the Factory Pattern for creating data providers
based on environment configuration. It ensures that the correct provider
is instantiated based on the DATA_PROVIDER environment variable.

Usage:
    from app.data import get_provider

    provider = get_provider()  # Returns configured provider
    df = await provider.fetch_candles("AAPL", Timeframe.DAY_1)
"""

from __future__ import annotations

import logging
from enum import Enum
from functools import lru_cache
from typing import TYPE_CHECKING, Final

from app.config import settings
from app.core.exceptions import ProviderError, ConfigurationError
from app.data.interfaces import MarketDataProvider, ProviderCapabilities

if TYPE_CHECKING:
    from typing import Type


logger = logging.getLogger(__name__)


class DataSourceType(str, Enum):
    """
    Supported data source types.

    YFINANCE: Free, best for development and EOD data
    POLYGON: Paid, best for production with real-time needs
    ALPACA: Paid, best for trading applications
    """

    YFINANCE = "yfinance"
    POLYGON = "polygon"
    ALPACA = "alpaca"


def _get_provider_class(source: DataSourceType) -> type[MarketDataProvider]:
    """
    Get the provider class for a given data source.

    Uses lazy imports to avoid loading unnecessary dependencies.

    Args:
        source: The data source type

    Returns:
        The provider class

    Raises:
        ProviderError: If the source type is not supported
    """
    if source == DataSourceType.YFINANCE:
        from app.data.providers.yfinance_provider import YFinanceProvider

        return YFinanceProvider

    elif source == DataSourceType.POLYGON:
        from app.data.providers.polygon_provider import PolygonProvider

        return PolygonProvider

    elif source == DataSourceType.ALPACA:
        from app.data.providers.alpaca_provider import AlpacaProvider

        return AlpacaProvider

    else:
        supported = ", ".join(s.value for s in DataSourceType)
        raise ProviderError(
            "factory",
            f"Unsupported data source: {source}. Supported: {supported}",
        )


def _validate_provider_config(source: DataSourceType) -> None:
    """
    Validate that required configuration exists for a provider.

    Args:
        source: The data source type

    Raises:
        ConfigurationError: If required configuration is missing
    """
    if source == DataSourceType.POLYGON:
        if not settings.is_polygon_configured():
            raise ConfigurationError(
                "Polygon provider requires POLYGON_API_KEY",
                missing_vars=["POLYGON_API_KEY"],
            )

    elif source == DataSourceType.ALPACA:
        if not settings.is_alpaca_configured():
            raise ConfigurationError(
                "Alpaca provider requires ALPACA_API_KEY and ALPACA_SECRET_KEY",
                missing_vars=["ALPACA_API_KEY", "ALPACA_SECRET_KEY"],
            )


@lru_cache(maxsize=1)
def get_provider() -> MarketDataProvider:
    """
    Get the configured data provider (singleton).

    The provider is determined by the DATA_PROVIDER environment variable.
    Default: YFINANCE

    Returns:
        Configured MarketDataProvider instance

    Raises:
        ProviderError: If the provider cannot be instantiated
        ConfigurationError: If required configuration is missing

    Example:
        # Set DATA_PROVIDER=polygon in .env
        provider = get_provider()
        print(provider.name)  # "polygon"
    """
    source_name = settings.data_provider.lower()

    try:
        source = DataSourceType(source_name)
    except ValueError:
        logger.warning(
            f"Invalid DATA_PROVIDER '{source_name}', falling back to yfinance"
        )
        source = DataSourceType.YFINANCE

    # Validate configuration
    _validate_provider_config(source)

    # Get and instantiate provider
    provider_class = _get_provider_class(source)

    try:
        provider = provider_class()
        logger.info(f"Initialized data provider: {provider.name}")
        return provider
    except Exception as e:
        raise ProviderError(
            "factory",
            f"Failed to instantiate {source.value} provider: {e}",
        ) from e


def get_provider_by_type(source: DataSourceType) -> MarketDataProvider:
    """
    Get a specific provider by type (not cached).

    Use this when you need a specific provider regardless of configuration,
    for example when you want to use multiple providers simultaneously.

    Args:
        source: The data source type

    Returns:
        New MarketDataProvider instance

    Raises:
        ProviderError: If the provider cannot be instantiated
        ConfigurationError: If required configuration is missing

    Example:
        # Get YFinance for historical data
        yf = get_provider_by_type(DataSourceType.YFINANCE)

        # Get Alpaca for trading
        alpaca = get_provider_by_type(DataSourceType.ALPACA)
    """
    _validate_provider_config(source)
    provider_class = _get_provider_class(source)
    return provider_class()


def clear_provider_cache() -> None:
    """
    Clear the cached provider instance.

    Use this if you need to re-initialize the provider,
    for example after changing environment variables at runtime.
    """
    get_provider.cache_clear()
    logger.info("Provider cache cleared")


def get_available_providers() -> list[str]:
    """
    Get list of available provider names.

    Returns:
        List of provider names that can be used with DATA_PROVIDER
    """
    return [source.value for source in DataSourceType]


def get_provider_capabilities(source: DataSourceType) -> dict[str, object]:
    """
    Get capabilities of a provider without fully instantiating it.

    This is useful for UI purposes to show what each provider supports.

    Args:
        source: The data source type

    Returns:
        Dictionary with provider capabilities

    Note:
        For providers requiring auth, this will fail if not configured.
        Use get_available_providers() for a safe list of options.
    """
    provider = get_provider_by_type(source)
    caps = provider.capabilities

    return {
        "name": provider.name,
        "supports_realtime": caps.supports_realtime,
        "supports_extended_hours": caps.supports_extended_hours,
        "supports_intraday": caps.supports_intraday,
        "min_timeframe": caps.min_timeframe.value,
        "max_history_days": caps.max_history_days,
        "rate_limit_per_minute": caps.rate_limit_per_minute,
        "requires_auth": caps.requires_auth,
    }
