"""
Polygon.io data provider implementation.

This is the PRODUCTION provider for high-quality, real-time market data.
Requires a paid API key for full functionality.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, Final

import httpx
import pandas as pd

from app.config import settings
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


# Mapping from our standardized timeframes to Polygon multiplier/timespan
TIMEFRAME_MAP: Final[dict[Timeframe, tuple[int, str]]] = {
    Timeframe.MINUTE_1: (1, "minute"),
    Timeframe.MINUTE_5: (5, "minute"),
    Timeframe.MINUTE_15: (15, "minute"),
    Timeframe.MINUTE_30: (30, "minute"),
    Timeframe.HOUR_1: (1, "hour"),
    Timeframe.HOUR_4: (4, "hour"),
    Timeframe.DAY_1: (1, "day"),
    Timeframe.WEEK_1: (1, "week"),
    Timeframe.MONTH_1: (1, "month"),
}

# Period to days mapping for date calculation
PERIOD_DAYS: Final[dict[Period, int]] = {
    Period.DAY_1: 1,
    Period.DAY_5: 5,
    Period.MONTH_1: 30,
    Period.MONTH_3: 90,
    Period.MONTH_6: 180,
    Period.YEAR_1: 365,
    Period.YEAR_2: 730,
    Period.YEAR_5: 1825,
    Period.MAX: 3650,  # ~10 years
}


class PolygonProvider(MarketDataProvider):
    """
    Polygon.io implementation of MarketDataProvider.

    Best for:
    - Production deployments requiring real-time data
    - Extended hours trading data
    - High-frequency data needs
    - Symbol search functionality

    Requires:
    - POLYGON_API_KEY environment variable
    - Paid subscription for full features
    """

    BASE_URL: Final[str] = "https://api.polygon.io"

    _api_key: str
    _client: httpx.AsyncClient

    def __init__(self) -> None:
        """Initialize the Polygon provider."""
        api_key = settings.polygon_api_key
        if not api_key:
            raise ProviderError(
                "polygon",
                "POLYGON_API_KEY environment variable is required",
            )
        self._api_key = api_key
        self._client = httpx.AsyncClient(timeout=30.0)

    @property
    def name(self) -> str:
        """Return provider name."""
        return "polygon"

    @property
    def capabilities(self) -> ProviderCapabilities:
        """Return provider capabilities."""
        return ProviderCapabilities(
            supports_realtime=True,
            supports_extended_hours=True,
            supports_intraday=True,
            min_timeframe=Timeframe.MINUTE_1,
            max_history_days=365 * 10,  # ~10 years
            rate_limit_per_minute=5,  # Free tier, higher for paid
            requires_auth=True,
        )

    async def fetch_candles(
        self,
        ticker: str,
        timeframe: Timeframe,
        period: Period | None = None,
        start: datetime | None = None,
        end: datetime | None = None,
    ) -> pd.DataFrame:
        """Fetch OHLCV data from Polygon.io."""
        try:
            # Calculate date range
            if start and end:
                from_date = start
                to_date = end
            else:
                days = PERIOD_DAYS.get(period or Period.YEAR_1, 365)
                to_date = datetime.now()
                from_date = to_date - timedelta(days=days)

            # Get timeframe parameters
            multiplier, timespan = TIMEFRAME_MAP.get(timeframe, (1, "day"))

            # Build URL
            url = (
                f"{self.BASE_URL}/v2/aggs/ticker/{ticker.upper()}/range/"
                f"{multiplier}/{timespan}/"
                f"{from_date.strftime('%Y-%m-%d')}/{to_date.strftime('%Y-%m-%d')}"
            )

            params: dict[str, Any] = {
                "apiKey": self._api_key,
                "adjusted": "true",
                "sort": "asc",
                "limit": 50000,
            }

            response = await self._client.get(url, params=params)
            response.raise_for_status()
            data: dict[str, Any] = response.json()

            if data.get("status") == "ERROR" or not data.get("results"):
                raise SymbolNotFoundError(ticker)

            # Convert to DataFrame
            df = pd.DataFrame(data["results"])

            # Normalize columns
            return self._normalize_dataframe(df)

        except SymbolNotFoundError:
            raise
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 404:
                raise SymbolNotFoundError(ticker) from e
            raise ProviderError(self.name, f"HTTP error: {e}") from e
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch candles: {e}") from e

    async def fetch_quote(self, ticker: str) -> Quote:
        """Fetch current quote from Polygon.io."""
        try:
            # Get previous day's data
            url = f"{self.BASE_URL}/v2/aggs/ticker/{ticker.upper()}/prev"
            params: dict[str, Any] = {"apiKey": self._api_key}

            response = await self._client.get(url, params=params)
            response.raise_for_status()
            data: dict[str, Any] = response.json()

            results: list[dict[str, Any]] = data.get("results", [])
            if not results or len(results) == 0:
                raise SymbolNotFoundError(ticker)

            result = results[0]

            # Get snapshot for real-time price
            snapshot_url = (
                f"{self.BASE_URL}/v2/snapshot/locale/us/markets/stocks/"
                f"tickers/{ticker.upper()}"
            )
            snapshot_response = await self._client.get(snapshot_url, params=params)
            snapshot_data: dict[str, Any] = snapshot_response.json()

            current_price: float = float(result["c"])
            prev_close: float = float(result["c"])

            if snapshot_data.get("ticker"):
                ticker_data: dict[str, Any] = snapshot_data["ticker"]
                last_trade: dict[str, Any] = ticker_data.get("lastTrade", {})
                prev_day: dict[str, Any] = ticker_data.get("prevDay", {})
                current_price = float(last_trade.get("p", current_price))
                prev_close = float(prev_day.get("c", prev_close))

            change: float = current_price - prev_close
            change_percent: float = (change / prev_close * 100) if prev_close else 0.0

            return Quote(
                symbol=ticker.upper(),
                price=current_price,
                open=float(result.get("o", 0)),
                high=float(result.get("h", 0)),
                low=float(result.get("l", 0)),
                close=float(result.get("c", 0)),
                volume=int(result.get("v", 0)),
                previous_close=prev_close,
                change=change,
                change_percent=change_percent,
                timestamp=datetime.now(),
                market_state="REGULAR",  # Polygon has separate endpoint for market status
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch quote: {e}") from e

    async def fetch_fundamentals(self, ticker: str) -> Fundamentals:
        """Fetch fundamental data from Polygon.io."""
        try:
            url = f"{self.BASE_URL}/v3/reference/tickers/{ticker.upper()}"
            params: dict[str, Any] = {"apiKey": self._api_key}

            response = await self._client.get(url, params=params)
            response.raise_for_status()
            data: dict[str, Any] = response.json()

            if not data.get("results"):
                raise SymbolNotFoundError(ticker)

            result: dict[str, Any] = data["results"]

            return Fundamentals(
                symbol=ticker.upper(),
                name=str(result.get("name", ticker)),
                sector=result.get("sic_description"),
                industry=None,  # Polygon uses SIC codes
                market_cap=int(result.get("market_cap", 0)),
                pe_ratio=None,  # Requires financials endpoint
                forward_pe=None,
                peg_ratio=None,
                eps=None,
                dividend=None,
                dividend_yield=None,
                beta=None,
                fifty_two_week_high=0.0,  # Requires separate endpoint
                fifty_two_week_low=0.0,
                average_volume=0,
                shares_outstanding=int(result.get("share_class_shares_outstanding", 0)),
                book_value=None,
                price_to_book=None,
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch fundamentals: {e}") from e

    async def search(self, query: str, limit: int = 10) -> Sequence[SearchResult]:
        """Search for symbols using Polygon.io."""
        try:
            url = f"{self.BASE_URL}/v3/reference/tickers"
            params: dict[str, Any] = {
                "apiKey": self._api_key,
                "search": query,
                "active": "true",
                "market": "stocks",
                "limit": limit,
            }

            response = await self._client.get(url, params=params)
            response.raise_for_status()
            data: dict[str, Any] = response.json()

            results: list[SearchResult] = []
            for item in data.get("results", []):
                results.append(
                    SearchResult(
                        symbol=str(item.get("ticker", "")),
                        name=str(item.get("name", "")),
                    )
                )

            return results

        except Exception:
            return []

    def _normalize_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Normalize Polygon DataFrame to standard format.

        Polygon returns: t, o, h, l, c, v, vw, n
        We need: timestamp, open, high, low, close, volume
        """
        # Rename columns
        df = df.rename(
            columns={
                "t": "timestamp",
                "o": "open",
                "h": "high",
                "l": "low",
                "c": "close",
                "v": "volume",
            }
        )

        # Convert timestamp from milliseconds to datetime
        df["timestamp"] = pd.to_datetime(df["timestamp"], unit="ms")

        # Select and order columns
        df = df[list(NORMALIZED_COLUMNS)].copy()

        # Ensure correct types
        df["open"] = df["open"].astype(float)
        df["high"] = df["high"].astype(float)
        df["low"] = df["low"].astype(float)
        df["close"] = df["close"].astype(float)
        df["volume"] = df["volume"].astype("int64")

        return df.sort_values("timestamp").reset_index(drop=True)

    async def close(self) -> None:
        """Close the HTTP client."""
        await self._client.aclose()
