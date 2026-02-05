"""
Abstract base class for market data providers.

This module defines the contract that ALL data providers must implement,
ensuring consistent data shapes regardless of the underlying source
(YFinance, Polygon, Alpaca, etc.).

Type Safety:
    All methods are strictly typed and return either dataclasses or
    validated DataFrames with guaranteed column schemas.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from typing import TYPE_CHECKING, Final, Sequence

if TYPE_CHECKING:
    import pandas as pd


class Timeframe(str, Enum):
    """Standardized timeframes across all providers."""

    MINUTE_1 = "1m"
    MINUTE_5 = "5m"
    MINUTE_15 = "15m"
    MINUTE_30 = "30m"
    HOUR_1 = "1h"
    HOUR_4 = "4h"
    DAY_1 = "1d"
    WEEK_1 = "1wk"
    MONTH_1 = "1mo"


class Period(str, Enum):
    """Standardized periods for historical data."""

    DAY_1 = "1d"
    DAY_5 = "5d"
    MONTH_1 = "1mo"
    MONTH_3 = "3mo"
    MONTH_6 = "6mo"
    YEAR_1 = "1y"
    YEAR_2 = "2y"
    YEAR_5 = "5y"
    MAX = "max"


# Strict column names for normalized DataFrames
NORMALIZED_COLUMNS: Final[tuple[str, ...]] = (
    "timestamp",
    "open",
    "high",
    "low",
    "close",
    "volume",
)


@dataclass(frozen=True, slots=True)
class ProviderCapabilities:
    """
    Capabilities and limitations of a data provider.

    This allows the system to adapt behavior based on what
    each provider can actually do.
    """

    supports_realtime: bool
    supports_extended_hours: bool
    supports_intraday: bool
    min_timeframe: Timeframe
    max_history_days: int
    rate_limit_per_minute: int
    requires_auth: bool


@dataclass(frozen=True, slots=True)
class Quote:
    """Standardized quote data structure."""

    symbol: str
    price: float
    open: float
    high: float
    low: float
    close: float
    volume: int
    previous_close: float
    change: float
    change_percent: float
    timestamp: datetime
    market_state: str  # "PRE", "REGULAR", "POST", "CLOSED"

    def to_dict(self) -> dict[str, str | float | int]:
        """Convert to dictionary for JSON serialization."""
        return {
            "symbol": self.symbol,
            "price": self.price,
            "open": self.open,
            "high": self.high,
            "low": self.low,
            "close": self.close,
            "volume": self.volume,
            "previousClose": self.previous_close,
            "change": self.change,
            "changePercent": self.change_percent,
            "timestamp": self.timestamp.isoformat(),
            "marketState": self.market_state,
        }


@dataclass(frozen=True, slots=True)
class Fundamentals:
    """Standardized fundamental data structure."""

    symbol: str
    name: str
    sector: str | None
    industry: str | None
    market_cap: int
    pe_ratio: float | None
    forward_pe: float | None
    peg_ratio: float | None
    eps: float | None
    dividend: float | None
    dividend_yield: float | None
    beta: float | None
    fifty_two_week_high: float
    fifty_two_week_low: float
    average_volume: int
    shares_outstanding: int
    book_value: float | None
    price_to_book: float | None

    def to_dict(self) -> dict[str, str | float | int | None]:
        """Convert to dictionary for JSON serialization."""
        return {
            "symbol": self.symbol,
            "name": self.name,
            "sector": self.sector,
            "industry": self.industry,
            "marketCap": self.market_cap,
            "peRatio": self.pe_ratio,
            "forwardPE": self.forward_pe,
            "pegRatio": self.peg_ratio,
            "eps": self.eps,
            "dividend": self.dividend,
            "dividendYield": self.dividend_yield,
            "beta": self.beta,
            "fiftyTwoWeekHigh": self.fifty_two_week_high,
            "fiftyTwoWeekLow": self.fifty_two_week_low,
            "averageVolume": self.average_volume,
            "sharesOutstanding": self.shares_outstanding,
            "bookValue": self.book_value,
            "priceToBook": self.price_to_book,
        }


@dataclass(frozen=True, slots=True)
class SearchResult:
    """Result from symbol search."""

    symbol: str
    name: str

    def to_dict(self) -> dict[str, str]:
        """Convert to dictionary for JSON serialization."""
        return {"symbol": self.symbol, "name": self.name}


class MarketDataProvider(ABC):
    """
    Abstract base class for all market data providers.

    This defines the contract that YFinance, Polygon, Alpaca, and any
    future providers must implement. The key guarantee is that ALL
    data returned is normalized to a consistent format.

    Type Safety:
        All abstract methods have strict type hints that implementations
        must follow. The validate_dataframe method enforces schema compliance.

    Usage:
        provider = YFinanceProvider()
        df = await provider.fetch_candles("AAPL", Timeframe.DAY_1)
        # df is GUARANTEED to have columns: timestamp, open, high, low, close, volume
    """

    @property
    @abstractmethod
    def name(self) -> str:
        """Unique identifier for this provider."""
        ...

    @property
    @abstractmethod
    def capabilities(self) -> ProviderCapabilities:
        """Return the capabilities of this provider."""
        ...

    @abstractmethod
    async def fetch_candles(
        self,
        ticker: str,
        timeframe: Timeframe,
        period: Period | None = None,
        start: datetime | None = None,
        end: datetime | None = None,
    ) -> pd.DataFrame:
        """
        Fetch OHLCV candle data for a ticker.

        Args:
            ticker: Stock symbol (e.g., "AAPL")
            timeframe: Candle timeframe (e.g., Timeframe.DAY_1)
            period: Lookback period (e.g., Period.YEAR_1)
            start: Start datetime (alternative to period)
            end: End datetime (alternative to period)

        Returns:
            pd.DataFrame with EXACTLY these columns:
            - timestamp: datetime64[ns]
            - open: float64
            - high: float64
            - low: float64
            - close: float64
            - volume: int64

        Raises:
            SymbolNotFoundError: If ticker doesn't exist
            ProviderError: If the underlying API fails
        """
        ...

    @abstractmethod
    async def fetch_quote(self, ticker: str) -> Quote:
        """
        Fetch current quote for a ticker.

        Args:
            ticker: Stock symbol

        Returns:
            Standardized Quote dataclass

        Raises:
            SymbolNotFoundError: If ticker doesn't exist
            ProviderError: If the underlying API fails
        """
        ...

    @abstractmethod
    async def fetch_fundamentals(self, ticker: str) -> Fundamentals:
        """
        Fetch fundamental data for a ticker.

        Args:
            ticker: Stock symbol

        Returns:
            Standardized Fundamentals dataclass

        Raises:
            SymbolNotFoundError: If ticker doesn't exist
            ProviderError: If the underlying API fails
        """
        ...

    @abstractmethod
    async def search(self, query: str, limit: int = 10) -> Sequence[SearchResult]:
        """
        Search for symbols matching a query.

        Args:
            query: Search string
            limit: Maximum results to return

        Returns:
            Sequence of SearchResult objects
        """
        ...

    def validate_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Validate and enforce the normalized column schema.

        This is a safety net - call this before returning ANY DataFrame
        to ensure it matches the contract.

        Args:
            df: DataFrame to validate

        Returns:
            Validated DataFrame with correct columns and types

        Raises:
            ValueError: If required columns are missing
        """
        import pandas as pd

        if df.empty:
            # Return empty DataFrame with correct schema
            return pd.DataFrame(columns=list(NORMALIZED_COLUMNS))

        # Check all required columns exist
        missing = set(NORMALIZED_COLUMNS) - set(df.columns)
        if missing:
            raise ValueError(f"Missing required columns: {missing}")

        # Select only normalized columns in correct order
        df = df[list(NORMALIZED_COLUMNS)].copy()

        # Enforce types
        df["timestamp"] = pd.to_datetime(df["timestamp"])
        df["open"] = df["open"].astype(float)
        df["high"] = df["high"].astype(float)
        df["low"] = df["low"].astype(float)
        df["close"] = df["close"].astype(float)
        df["volume"] = df["volume"].astype("int64")

        return df
