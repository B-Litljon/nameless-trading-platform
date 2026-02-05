"""Technical analysis service."""

from datetime import datetime
from typing import Optional

import pandas as pd

from app.core import Result, ok, err
from app.core.indicators import calculate_rsi, calculate_macd, calculate_bollinger_bands
from app.services.data_provider import DataProvider


class TechnicalAnalysisService:
    """Service for calculating technical indicators."""

    def __init__(self, provider: DataProvider) -> None:
        self._provider = provider

    async def calculate_indicators(
        self,
        symbol: str,
        indicators: list[str],
        period: str = "6mo",
        rsi_period: int = 14,
        macd_fast: int = 12,
        macd_slow: int = 26,
        macd_signal: int = 9,
        bb_period: int = 20,
        bb_std: float = 2.0,
    ) -> Result[dict, Exception]:
        """
        Calculate technical indicators for a symbol.

        Args:
            symbol: Stock symbol
            indicators: List of indicators to calculate
            period: Historical data period
            rsi_period: RSI period
            macd_fast: MACD fast period
            macd_slow: MACD slow period
            macd_signal: MACD signal period
            bb_period: Bollinger Bands period
            bb_std: Bollinger Bands standard deviation

        Returns:
            Result containing indicator data or error
        """
        # Get historical data
        history_result = await self._provider.get_history(
            symbol,
            interval="1d",
            period=period,
        )

        if history_result.is_err():
            return err(history_result.error)

        df = history_result.unwrap()
        close = df["close"]

        # Calculate requested indicators
        result_indicators: dict = {}

        if "rsi" in indicators:
            result_indicators["rsi"] = calculate_rsi(
                close,
                period=rsi_period,
            )

        if "macd" in indicators:
            result_indicators["macd"] = calculate_macd(
                close,
                fast_period=macd_fast,
                slow_period=macd_slow,
                signal_period=macd_signal,
            )

        if "bollinger" in indicators:
            result_indicators["bollinger"] = calculate_bollinger_bands(
                close,
                period=bb_period,
                std_dev=bb_std,
            )

        if "sma" in indicators:
            result_indicators["sma"] = self._calculate_sma(close, period=20)

        if "ema" in indicators:
            result_indicators["ema"] = self._calculate_ema(close, period=20)

        if "atr" in indicators:
            result_indicators["atr"] = self._calculate_atr(df, period=14)

        if "obv" in indicators:
            result_indicators["obv"] = self._calculate_obv(df)

        return ok({
            "symbol": symbol.upper(),
            "calculatedAt": datetime.now().isoformat(),
            "indicators": result_indicators,
        })

    def _calculate_sma(self, close: pd.Series, period: int = 20) -> dict:
        """Calculate Simple Moving Average."""
        sma = close.rolling(window=period).mean()
        
        series_data = []
        for idx, value in sma.dropna().items():
            if isinstance(idx, pd.Timestamp):
                series_data.append({
                    "timestamp": idx.isoformat(),
                    "value": round(float(value), 2),
                })

        return {
            "period": period,
            "current": round(float(sma.iloc[-1]), 2),
            "series": series_data,
        }

    def _calculate_ema(self, close: pd.Series, period: int = 20) -> dict:
        """Calculate Exponential Moving Average."""
        ema = close.ewm(span=period, adjust=False).mean()
        
        series_data = []
        for idx, value in ema.items():
            if isinstance(idx, pd.Timestamp):
                series_data.append({
                    "timestamp": idx.isoformat(),
                    "value": round(float(value), 2),
                })

        return {
            "period": period,
            "current": round(float(ema.iloc[-1]), 2),
            "series": series_data,
        }

    def _calculate_atr(self, df: pd.DataFrame, period: int = 14) -> dict:
        """Calculate Average True Range."""
        high = df["high"]
        low = df["low"]
        close = df["close"]

        # True Range
        tr1 = high - low
        tr2 = abs(high - close.shift())
        tr3 = abs(low - close.shift())
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)

        # ATR
        atr = tr.rolling(window=period).mean()

        series_data = []
        for idx, value in atr.dropna().items():
            if isinstance(idx, pd.Timestamp):
                series_data.append({
                    "timestamp": idx.isoformat(),
                    "value": round(float(value), 2),
                })

        return {
            "period": period,
            "current": round(float(atr.iloc[-1]), 2),
            "series": series_data,
        }

    def _calculate_obv(self, df: pd.DataFrame) -> dict:
        """Calculate On-Balance Volume."""
        close = df["close"]
        volume = df["volume"]

        # OBV
        obv = (volume * (~close.diff().le(0) * 2 - 1)).cumsum()

        series_data = []
        for idx, value in obv.items():
            if isinstance(idx, pd.Timestamp):
                series_data.append({
                    "timestamp": idx.isoformat(),
                    "value": int(value),
                })

        return {
            "period": 0,  # OBV doesn't have a period
            "current": int(obv.iloc[-1]),
            "series": series_data,
        }
