"""
Alpaca data provider implementation.

This provider is optimized for TRADING use cases where you need both
market data AND order execution through the same interface.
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


# Mapping from our standardized timeframes to Alpaca timeframes
TIMEFRAME_MAP: Final[dict[Timeframe, str]] = {
    Timeframe.MINUTE_1: "1Min",
    Timeframe.MINUTE_5: "5Min",
    Timeframe.MINUTE_15: "15Min",
    Timeframe.MINUTE_30: "30Min",
    Timeframe.HOUR_1: "1Hour",
    Timeframe.HOUR_4: "4Hour",
    Timeframe.DAY_1: "1Day",
    Timeframe.WEEK_1: "1Week",
    Timeframe.MONTH_1: "1Month",
}

# Period to days mapping
PERIOD_DAYS: Final[dict[Period, int]] = {
    Period.DAY_1: 1,
    Period.DAY_5: 5,
    Period.MONTH_1: 30,
    Period.MONTH_3: 90,
    Period.MONTH_6: 180,
    Period.YEAR_1: 365,
    Period.YEAR_2: 730,
    Period.YEAR_5: 1825,
    Period.MAX: 3650,
}


class AlpacaProvider(MarketDataProvider):
    """
    Alpaca implementation of MarketDataProvider.

    Best for:
    - Trading applications (paper or live)
    - Real-time market data with order execution
    - Extended hours trading
    - Crypto trading (with Alpaca crypto endpoints)

    Requires:
    - ALPACA_API_KEY environment variable
    - ALPACA_SECRET_KEY environment variable
    - ALPACA_BASE_URL (default: paper trading)
    """

    DATA_URL: Final[str] = "https://data.alpaca.markets"

    _api_key: str
    _secret_key: str
    _base_url: str
    _headers: dict[str, str]
    _client: httpx.AsyncClient

    def __init__(self) -> None:
        """Initialize the Alpaca provider."""
        api_key = settings.alpaca_api_key
        secret_key = settings.alpaca_secret_key
        base_url = settings.alpaca_base_url

        if not api_key or not secret_key:
            raise ProviderError(
                "alpaca",
                "ALPACA_API_KEY and ALPACA_SECRET_KEY environment variables are required",
            )

        self._api_key = api_key
        self._secret_key = secret_key
        self._base_url = base_url

        self._headers = {
            "APCA-API-KEY-ID": self._api_key,
            "APCA-API-SECRET-KEY": self._secret_key,
        }

        self._client = httpx.AsyncClient(
            headers=self._headers,
            timeout=30.0,
        )

    @property
    def name(self) -> str:
        """Return provider name."""
        return "alpaca"

    @property
    def capabilities(self) -> ProviderCapabilities:
        """Return provider capabilities."""
        return ProviderCapabilities(
            supports_realtime=True,
            supports_extended_hours=True,
            supports_intraday=True,
            min_timeframe=Timeframe.MINUTE_1,
            max_history_days=365 * 6,  # ~6 years
            rate_limit_per_minute=200,  # Free tier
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
        """Fetch OHLCV data from Alpaca."""
        try:
            # Calculate date range
            if start and end:
                from_date = start
                to_date = end
            else:
                days = PERIOD_DAYS.get(period or Period.YEAR_1, 365)
                to_date = datetime.now()
                from_date = to_date - timedelta(days=days)

            # Get Alpaca timeframe
            alpaca_timeframe = TIMEFRAME_MAP.get(timeframe, "1Day")

            # Build URL
            url = f"{self.DATA_URL}/v2/stocks/{ticker.upper()}/bars"

            params: dict[str, Any] = {
                "timeframe": alpaca_timeframe,
                "start": from_date.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "end": to_date.strftime("%Y-%m-%dT%H:%M:%SZ"),
                "adjustment": "all",
                "limit": 10000,
            }

            all_bars: list[dict[str, Any]] = []
            next_page_token: str | None = None

            # Handle pagination
            while True:
                if next_page_token:
                    params["page_token"] = next_page_token

                response = await self._client.get(url, params=params)
                response.raise_for_status()
                data: dict[str, Any] = response.json()

                bars: list[dict[str, Any]] = data.get("bars", [])
                if not bars:
                    break

                all_bars.extend(bars)
                next_page_token = data.get("next_page_token")

                if not next_page_token:
                    break

            if not all_bars:
                raise SymbolNotFoundError(ticker)

            # Convert to DataFrame
            df = pd.DataFrame(all_bars)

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
        """Fetch current quote from Alpaca."""
        try:
            # Get latest trade
            trade_url = f"{self.DATA_URL}/v2/stocks/{ticker.upper()}/trades/latest"
            trade_response = await self._client.get(trade_url)
            trade_response.raise_for_status()
            trade_data: dict[str, Any] = trade_response.json()

            # Get latest quote (bid/ask)
            quote_url = f"{self.DATA_URL}/v2/stocks/{ticker.upper()}/quotes/latest"
            quote_response = await self._client.get(quote_url)
            quote_response.raise_for_status()
            # Note: quote_data available if needed for bid/ask
            # quote_data: dict[str, Any] = quote_response.json()

            # Get latest bar for OHLC
            bar_url = f"{self.DATA_URL}/v2/stocks/{ticker.upper()}/bars/latest"
            bar_params: dict[str, str] = {"timeframe": "1Day"}
            bar_response = await self._client.get(bar_url, params=bar_params)
            bar_response.raise_for_status()
            bar_data: dict[str, Any] = bar_response.json()

            if not trade_data.get("trade"):
                raise SymbolNotFoundError(ticker)

            trade: dict[str, Any] = trade_data["trade"]
            bar: dict[str, Any] = bar_data.get("bar", {})

            current_price: float = float(trade.get("p", 0))
            prev_close: float = float(bar.get("c", current_price))
            change: float = current_price - prev_close
            change_percent: float = (change / prev_close * 100) if prev_close else 0.0

            # Parse timestamp
            timestamp_str: str = trade.get("t", "")
            timestamp: datetime
            if timestamp_str:
                timestamp = datetime.fromisoformat(timestamp_str.replace("Z", "+00:00"))
            else:
                timestamp = datetime.now()

            return Quote(
                symbol=ticker.upper(),
                price=current_price,
                open=float(bar.get("o", 0)),
                high=float(bar.get("h", 0)),
                low=float(bar.get("l", 0)),
                close=float(bar.get("c", 0)),
                volume=int(bar.get("v", 0)),
                previous_close=prev_close,
                change=change,
                change_percent=change_percent,
                timestamp=timestamp,
                market_state="REGULAR",  # Alpaca has separate clock endpoint
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch quote: {e}") from e

    async def fetch_fundamentals(self, ticker: str) -> Fundamentals:
        """
        Fetch fundamental data.

        Note: Alpaca's free tier has limited fundamental data.
        For full fundamentals, consider using Polygon or YFinance.
        """
        # Alpaca doesn't provide comprehensive fundamentals on free tier
        # Return minimal data structure
        try:
            # Try to validate the symbol exists by fetching a quote
            await self.fetch_quote(ticker)

            return Fundamentals(
                symbol=ticker.upper(),
                name=ticker.upper(),  # Alpaca doesn't provide company names easily
                sector=None,
                industry=None,
                market_cap=0,
                pe_ratio=None,
                forward_pe=None,
                peg_ratio=None,
                eps=None,
                dividend=None,
                dividend_yield=None,
                beta=None,
                fifty_two_week_high=0.0,
                fifty_two_week_low=0.0,
                average_volume=0,
                shares_outstanding=0,
                book_value=None,
                price_to_book=None,
            )

        except SymbolNotFoundError:
            raise
        except Exception as e:
            raise ProviderError(self.name, f"Failed to fetch fundamentals: {e}") from e

    async def search(self, query: str, limit: int = 10) -> Sequence[SearchResult]:
        """
        Search for symbols.

        Note: Alpaca's asset endpoint doesn't have search, so we list
        all assets and filter. For production, use Polygon search.
        """
        try:
            # Get all tradeable assets
            url = f"{self._base_url}/v2/assets"
            params: dict[str, str] = {
                "status": "active",
                "asset_class": "us_equity",
            }

            response = await self._client.get(url, params=params)
            response.raise_for_status()
            assets: list[dict[str, Any]] = response.json()

            # Filter by query
            query_upper = query.upper()
            results: list[SearchResult] = []

            for asset in assets:
                symbol: str = str(asset.get("symbol", ""))
                name: str = str(asset.get("name", ""))

                if query_upper in symbol or query_upper in name.upper():
                    results.append(SearchResult(symbol=symbol, name=name))

                    if len(results) >= limit:
                        break

            return results

        except Exception:
            return []

    def _normalize_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Normalize Alpaca DataFrame to standard format.

        Alpaca returns: t, o, h, l, c, v, n, vw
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

        # Convert timestamp
        df["timestamp"] = pd.to_datetime(df["timestamp"])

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

    # === TRADING-SPECIFIC METHODS ===
    # These are Alpaca-specific and not part of the base interface

    async def get_account(self) -> dict[str, Any]:
        """Get trading account information."""
        try:
            url = f"{self._base_url}/v2/account"
            response = await self._client.get(url)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            raise ProviderError(self.name, f"Failed to get account: {e}") from e

    async def get_positions(self) -> list[dict[str, Any]]:
        """Get current positions."""
        try:
            url = f"{self._base_url}/v2/positions"
            response = await self._client.get(url)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            raise ProviderError(self.name, f"Failed to get positions: {e}") from e
