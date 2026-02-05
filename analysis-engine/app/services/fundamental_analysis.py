"""Fundamental analysis service."""

from app.core import Result, ok, err
from app.services.data_provider import DataProvider


class FundamentalAnalysisService:
    """Service for fetching fundamental data."""

    def __init__(self, provider: DataProvider) -> None:
        self._provider = provider

    async def get_fundamentals(self, symbol: str) -> Result[dict, Exception]:
        """
        Get fundamental data for a symbol.

        Args:
            symbol: Stock symbol

        Returns:
            Result containing fundamental data or error
        """
        return await self._provider.get_fundamentals(symbol)
