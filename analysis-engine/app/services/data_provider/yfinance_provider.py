"""YFinance data provider implementation."""

import asyncio
from datetime import datetime
from typing import Optional
from concurrent.futures import ThreadPoolExecutor

import pandas as pd
import yfinance as yf

from app.core import Result, ok, err, SymbolNotFoundError, ProviderError
from .base import DataProvider


class YFinanceProvider(DataProvider):
    """Data provider using Yahoo Finance (yfinance)."""

    def __init__(self) -> None:
        self._executor = ThreadPoolExecutor(max_workers=4)

    @property
    def name(self) -> str:
        return "yfinance"

    def _get_ticker(self, symbol: str) -> yf.Ticker:
        """Get yfinance Ticker object."""
        return yf.Ticker(symbol.upper())

    async def get_quote(self, symbol: str) -> Result[dict, Exception]:
        """Get current quote for a symbol."""
        try:
            loop = asyncio.get_event_loop()
            ticker = self._get_ticker(symbol)

            # Run in executor to avoid blocking
            info = await loop.run_in_executor(
                self._executor,
                lambda: ticker.info,
            )

            if not info or info.get("regularMarketPrice") is None:
                return err(SymbolNotFoundError(symbol))

            # Determine market state
            market_state = "CLOSED"
            if info.get("marketState"):
                state = info["marketState"].upper()
                if "PRE" in state:
                    market_state = "PRE"
                elif "REGULAR" in state or "OPEN" in state:
                    market_state = "REGULAR"
                elif "POST" in state:
                    market_state = "POST"

            quote = {
                "symbol": symbol.upper(),
                "price": info.get("regularMarketPrice", 0),
                "open": info.get("regularMarketOpen", 0),
                "high": info.get("regularMarketDayHigh", 0),
                "low": info.get("regularMarketDayLow", 0),
                "close": info.get("regularMarketPreviousClose", 0),
                "volume": info.get("regularMarketVolume", 0),
                "previousClose": info.get("regularMarketPreviousClose", 0),
                "change": info.get("regularMarketChange", 0),
                "changePercent": info.get("regularMarketChangePercent", 0),
                "timestamp": datetime.now().isoformat(),
                "marketState": market_state,
            }

            return ok(quote)

        except Exception as e:
            return err(ProviderError("yfinance", str(e)))

    async def get_history(
        self,
        symbol: str,
        interval: str = "1d",
        period: str = "1y",
        start: Optional[str] = None,
        end: Optional[str] = None,
    ) -> Result[pd.DataFrame, Exception]:
        """Get historical OHLCV data."""
        try:
            loop = asyncio.get_event_loop()
            ticker = self._get_ticker(symbol)

            # Build kwargs
            kwargs: dict = {"interval": interval}
            if start and end:
                kwargs["start"] = start
                kwargs["end"] = end
            else:
                kwargs["period"] = period

            # Run in executor
            df = await loop.run_in_executor(
                self._executor,
                lambda: ticker.history(**kwargs),
            )

            if df.empty:
                return err(SymbolNotFoundError(symbol))

            # Standardize column names
            df = df.rename(columns={
                "Open": "open",
                "High": "high",
                "Low": "low",
                "Close": "close",
                "Volume": "volume",
            })

            # Keep only OHLCV columns
            df = df[["open", "high", "low", "close", "volume"]]

            return ok(df)

        except Exception as e:
            return err(ProviderError("yfinance", str(e)))

    async def get_fundamentals(self, symbol: str) -> Result[dict, Exception]:
        """Get fundamental data for a symbol."""
        try:
            loop = asyncio.get_event_loop()
            ticker = self._get_ticker(symbol)

            info = await loop.run_in_executor(
                self._executor,
                lambda: ticker.info,
            )

            if not info or info.get("regularMarketPrice") is None:
                return err(SymbolNotFoundError(symbol))

            fundamentals = {
                "symbol": symbol.upper(),
                "name": info.get("shortName", info.get("longName", symbol)),
                "sector": info.get("sector"),
                "industry": info.get("industry"),
                "marketCap": info.get("marketCap", 0),
                "peRatio": info.get("trailingPE"),
                "forwardPE": info.get("forwardPE"),
                "pegRatio": info.get("pegRatio"),
                "eps": info.get("trailingEps"),
                "dividend": info.get("dividendRate"),
                "dividendYield": info.get("dividendYield"),
                "beta": info.get("beta"),
                "fiftyTwoWeekHigh": info.get("fiftyTwoWeekHigh", 0),
                "fiftyTwoWeekLow": info.get("fiftyTwoWeekLow", 0),
                "averageVolume": info.get("averageVolume", 0),
                "sharesOutstanding": info.get("sharesOutstanding", 0),
                "bookValue": info.get("bookValue"),
                "priceToBook": info.get("priceToBook"),
            }

            return ok(fundamentals)

        except Exception as e:
            return err(ProviderError("yfinance", str(e)))

    async def search(self, query: str) -> Result[list[dict], Exception]:
        """Search for symbols."""
        try:
            loop = asyncio.get_event_loop()

            # yfinance doesn't have a proper search, so we try to get the ticker info
            # In production, you'd use a proper search API
            ticker = self._get_ticker(query)

            info = await loop.run_in_executor(
                self._executor,
                lambda: ticker.info,
            )

            if info and info.get("regularMarketPrice") is not None:
                return ok([{
                    "symbol": query.upper(),
                    "name": info.get("shortName", info.get("longName", query)),
                }])

            # Return empty list if not found
            return ok([])

        except Exception as e:
            # Don't fail on search errors, just return empty
            return ok([])
