"""
YFinance data provider implementation.

This is the DEFAULT provider for development. YFinance is free but has
limitations (rate limiting, delayed data, no extended hours for some endpoints).
"""

from __future__ import annotations

import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from typing import TYPE_CHECKING, Any, Final

import pandas as pd
import yfinance as yf

from app.core.exceptions import ProviderError, SymbolNotFoundError
from app.data.interfaces import (
    Fundamentals,
    MarketDataProvider,
    NORMALIZED_COLUMNS,
    Period,
    ProviderCapabilities,
    Quote,
    SearchResult,
    Timeframe,
)

if TYPE_CHECKING:
    from collections.abc import Sequence


# Mapping from our standardized timeframes to yfinance intervals
TIMEFRAME_MAP: Final[dict[Timeframe, str]] = {
    Timeframe.MINUTE_1: "1m",
    Timeframe.MINUTE_5: "5m",
    Timeframe.MINUTE_15: "15m",
    Timeframe.MINUTE_30: "30m",
    Timeframe.HOUR_1: "1h",
    Timeframe.HOUR_4: "1h",  # yfinance doesn't support 4h, use 1h
    Timeframe.DAY_1: "1d",
    Timeframe.WEEK_1: "1wk",
    Timeframe.MONTH_1: "1mo",
}

# Mapping from our standardized periods to yfinance periods
PERIOD_MAP: Final[dict[Period, str]] = {
    Period.DAY_1: "1d",
    Period.DAY_5: "5d",
    Period.MONTH_1: "1mo",
    Period.MONTH_3: "3mo",
    Period.MONTH_6: "6mo",
    Period.YEAR_1: "1y",
    Period.YEAR_2: "2y",
    Period.YEAR_5: "5y",
    Period.MAX: "max",
}


class YFinanceProvider(MarketDataProvider):
    """
    YFinance implementation of MarketDataProvider.

    Best for:
    - Development and testing
    - EOD (End of Day) analysis
    - Backtesting with daily data

    Limitations:
    - Rate limited (varies, ~2000 requests/hour)
    - Intraday data limited to last 60 days
    - No official extended hours data
    - Data may be delayed 15-20 minutes
    """

    _executor: ThreadPoolExecutor

    def __init__(self, max_workers: int = 4) -> None:
        """
        Initialize the YFinance provider.

        Args:
            max_workers: Thread pool size for async operations
        """
        self._executor = ThreadPoolExecutor(max_workers=max_workers)

    @property
    def name(self) -> str:
        """Return provider name."""
        return "yfinance"

    @property
    def capabilities(self) -> ProviderCapabilities:
        """Return provider capabilities."""
        return ProviderCapabilities(
            supports_realtime=False,
            supports_extended_hours=False,
            supports_intraday=True,
            min_timeframe=Timeframe.MINUTE_1,
            max_history_days=365 * 5,  # ~5 years for daily
            rate_limit_per_minute=30,  # Conservative estimate
            requires_auth=False,
        )

    def _get_ticker(self, symbol: str) -> yf.Ticker:
        """Create a yfinance Ticker object."""
        return yf.Ticker(symbol.upper().strip())

    async def fetch_candles(
        self,
        ticker: str,
        timeframe: Timeframe,
        period: Period | None = None,
        start: datetime | None = None,
        end: datetime | None = None,
    ) -> pd.DataFrame:
        """
        Fetch OHLCV data from YFinance.

        The returned DataFrame is GUARANTEED to have exactly:
        ['timestamp', 'open', 'high', 'low', 'close', 'volume']
        """
        loop = asyncio.get_event_loop()

        try:
            yf_ticker = self._get_ticker(ticker)
            yf_interval = TIMEFRAME_MAP.get(timeframe, "1d")

            # Build kwargs for yfinance
            kwargs: dict[str, Any] = {"interval": yf_interval}

            if start and end:
                kwargs["start"] = start.strftime("%Y-%m-%d")
                kwargs["end"] = end.strftime("%Y-%m-%d")
            else:
                yf_period = PERIOD_MAP.get(period or Period.YEAR_1, "1y")
                kwargs["period"] = yf_period

            # Execute in thread pool (yfinance is synchronous)
            df: pd.DataFrame = await loop.run_in_executor(
                self._executor,
                lambda: yf_ticker.history(**kwargs),
            )

            if df.empty:
                raise SymbolNotFoundError(ticker)

            # Normalize the DataFrame
            return self._normalize_dataframe(df)

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch candles: {e}") from e

    async def fetch_quote(self, ticker: str) -> Quote:
        """Fetch current quote from YFinance."""
        loop = asyncio.get_event_loop()

        try:
            yf_ticker = self._get_ticker(ticker)

            info: dict[str, Any] = await loop.run_in_executor(
                self._executor,
                lambda: yf_ticker.info,
            )

            if not info or info.get("regularMarketPrice") is None:
                raise SymbolNotFoundError(ticker)

            # Determine market state
            market_state = self._parse_market_state(info.get("marketState", ""))

            return Quote(
                symbol=ticker.upper(),
                price=float(info.get("regularMarketPrice", 0)),
                open=float(info.get("regularMarketOpen", 0)),
                high=float(info.get("regularMarketDayHigh", 0)),
                low=float(info.get("regularMarketDayLow", 0)),
                close=float(info.get("regularMarketPreviousClose", 0)),
                volume=int(info.get("regularMarketVolume", 0)),
                previous_close=float(info.get("regularMarketPreviousClose", 0)),
                change=float(info.get("regularMarketChange", 0)),
                change_percent=float(info.get("regularMarketChangePercent", 0)),
                timestamp=datetime.now(),
                market_state=market_state,
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch quote: {e}") from e

    async def fetch_fundamentals(self, ticker: str) -> Fundamentals:
        """Fetch fundamental data from YFinance."""
        loop = asyncio.get_event_loop()

        try:
            yf_ticker = self._get_ticker(ticker)

            info: dict[str, Any] = await loop.run_in_executor(
                self._executor,
                lambda: yf_ticker.info,
            )

            if not info or info.get("regularMarketPrice") is None:
                raise SymbolNotFoundError(ticker)

            return Fundamentals(
                symbol=ticker.upper(),
                name=info.get("shortName") or info.get("longName") or ticker,
                sector=info.get("sector"),
                industry=info.get("industry"),
                market_cap=int(info.get("marketCap", 0)),
                pe_ratio=self._safe_float(info.get("trailingPE")),
                forward_pe=self._safe_float(info.get("forwardPE")),
                peg_ratio=self._safe_float(info.get("pegRatio")),
                eps=self._safe_float(info.get("trailingEps")),
                dividend=self._safe_float(info.get("dividendRate")),
                dividend_yield=self._safe_float(info.get("dividendYield")),
                beta=self._safe_float(info.get("beta")),
                fifty_two_week_high=float(info.get("fiftyTwoWeekHigh", 0)),
                fifty_two_week_low=float(info.get("fiftyTwoWeekLow", 0)),
                average_volume=int(info.get("averageVolume", 0)),
                shares_outstanding=int(info.get("sharesOutstanding", 0)),
                book_value=self._safe_float(info.get("bookValue")),
                price_to_book=self._safe_float(info.get("priceToBook")),
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch fundamentals: {e}") from e

    async def search(self, query: str, limit: int = 10) -> Sequence[SearchResult]:
        """
        Search for symbols.

        Note: YFinance doesn't have a proper search API, so we validate
        the symbol directly. For production, use Polygon or another provider
        with proper search capabilities.
        """
        loop = asyncio.get_event_loop()

        try:
            # Try to fetch the ticker to validate it exists
            yf_ticker = self._get_ticker(query)

            info: dict[str, Any] = await loop.run_in_executor(
                self._executor,
                lambda: yf_ticker.info,
            )

            if info and info.get("regularMarketPrice") is not None:
                return [
                    SearchResult(
                        symbol=query.upper(),
                        name=info.get("shortName") or info.get("longName") or query,
                    )
                ]

            return []

        except Exception:
            # Search failures shouldn't crash - just return empty
            return []

    def _normalize_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Normalize YFinance DataFrame to standard format.

        YFinance returns columns: Open, High, Low, Close, Volume, Dividends, Stock Splits
        We need: timestamp, open, high, low, close, volume
        """
        # Reset index to get timestamp as column
        df = df.reset_index()

        # YFinance uses different column names based on version/endpoint
        # Handle both "Date" and "Datetime" index names
        if "Date" in df.columns:
            df = df.rename(columns={"Date": "timestamp"})
        elif "Datetime" in df.columns:
            df = df.rename(columns={"Datetime": "timestamp"})
        elif "index" in df.columns:
            df = df.rename(columns={"index": "timestamp"})

        # Normalize column names to lowercase
        df.columns = df.columns.str.lower()

        # Ensure we have all required columns
        required = set(NORMALIZED_COLUMNS)
        available = set(df.columns)

        if not required.issubset(available):
            missing = required - available
            raise ProviderError(
                self.name,
                f"YFinance returned unexpected columns. Missing: {missing}",
            )

        # Select only the columns we need, in the correct order
        df = df[list(NORMALIZED_COLUMNS)].copy()

        # Ensure correct types
        df["timestamp"] = pd.to_datetime(df["timestamp"])
        df["open"] = df["open"].astype(float)
        df["high"] = df["high"].astype(float)
        df["low"] = df["low"].astype(float)
        df["close"] = df["close"].astype(float)
        df["volume"] = df["volume"].astype("int64")

        # Sort by timestamp ascending
        df = df.sort_values("timestamp").reset_index(drop=True)

        return df

    @staticmethod
    def _parse_market_state(state: str) -> str:
        """Parse YFinance market state to standard format."""
        state = state.upper()
        if "PRE" in state:
            return "PRE"
        elif "REGULAR" in state or "OPEN" in state:
            return "REGULAR"
        elif "POST" in state:
            return "POST"
        else:
            return "CLOSED"

    @staticmethod
    def _safe_float(value: Any) -> float | None:
        """Safely convert to float, returning None for invalid values."""
        if value is None:
            return None
        try:
            return float(value)
        except (TypeError, ValueError):
            return None
