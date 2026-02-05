"""Abstract base class for data providers."""

from abc import ABC, abstractmethod
from typing import Optional

import pandas as pd

from app.core import Result


class DataProvider(ABC):
    """Abstract interface for stock data providers."""

    @abstractmethod
    async def get_quote(self, symbol: str) -> Result[dict, Exception]:
        """
        Get current quote for a symbol.

        Args:
            symbol: Stock symbol (e.g., 'AAPL')

        Returns:
            Result containing quote data or error
        """
        pass

    @abstractmethod
    async def get_history(
        self,
        symbol: str,
        interval: str = "1d",
        period: str = "1y",
        start: Optional[str] = None,
        end: Optional[str] = None,
    ) -> Result[pd.DataFrame, Exception]:
        """
        Get historical OHLCV data.

        Args:
            symbol: Stock symbol
            interval: Data interval (1m, 5m, 15m, 1h, 1d, 1wk, 1mo)
            period: Data period (1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, max)
            start: Start date (YYYY-MM-DD)
            end: End date (YYYY-MM-DD)

        Returns:
            Result containing DataFrame with OHLCV data or error
        """
        pass

    @abstractmethod
    async def get_fundamentals(self, symbol: str) -> Result[dict, Exception]:
        """
        Get fundamental data for a symbol.

        Args:
            symbol: Stock symbol

        Returns:
            Result containing fundamental data or error
        """
        pass

    @abstractmethod
    async def search(self, query: str) -> Result[list[dict], Exception]:
        """
        Search for symbols.

        Args:
            query: Search query

        Returns:
            Result containing list of matching symbols or error
        """
        pass

    @property
    @abstractmethod
    def name(self) -> str:
        """Provider name."""
        pass
