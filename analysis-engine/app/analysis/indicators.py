"""
Vectorized technical indicator calculations.

All functions in this module:
1. Accept a NORMALIZED DataFrame with columns: timestamp, open, high, low, close, volume
2. Use pure Pandas/NumPy vectorization (no loops)
3. Return structured dictionaries ready for JSON serialization

Performance Note:
    These implementations are optimized for batch processing.
    For real-time streaming, consider incremental calculation approaches.
"""

from __future__ import annotations

from typing import Any, Literal, TypedDict

import numpy as np
import pandas as pd


# Type definitions for return values
RSISignal = Literal["OVERSOLD", "NEUTRAL", "OVERBOUGHT"]
TrendSignal = Literal["BULLISH", "BEARISH", "NEUTRAL"]


class TimeSeriesPoint(TypedDict):
    """Single point in a time series."""

    timestamp: str
    value: float


class RSIResult(TypedDict):
    """RSI calculation result."""

    period: int
    current: float
    signal: RSISignal
    series: list[TimeSeriesPoint]


class SMAResult(TypedDict):
    """SMA calculation result."""

    period: int
    current: float | int
    series: list[TimeSeriesPoint]


class MACDCurrentValues(TypedDict):
    """Current MACD values."""

    macd: float
    signal: float
    histogram: float


class MACDSeriesPoint(TypedDict):
    """Single point in MACD series."""

    timestamp: str
    macd: float
    signal: float
    histogram: float


class MACDResult(TypedDict):
    """MACD calculation result."""

    fastPeriod: int
    slowPeriod: int
    signalPeriod: int
    current: MACDCurrentValues
    trend: TrendSignal
    series: list[MACDSeriesPoint]


class BollingerCurrentValues(TypedDict):
    """Current Bollinger Bands values."""

    upper: float
    middle: float
    lower: float
    bandwidth: float
    percentB: float


class BollingerSeriesPoint(TypedDict):
    """Single point in Bollinger Bands series."""

    timestamp: str
    upper: float
    middle: float
    lower: float


class BollingerResult(TypedDict):
    """Bollinger Bands calculation result."""

    period: int
    stdDev: float
    current: BollingerCurrentValues
    series: list[BollingerSeriesPoint]


def _series_to_list(
    series: pd.Series,  # type: ignore[type-arg]
    timestamps: pd.Series,  # type: ignore[type-arg]
    decimals: int = 2,
) -> list[TimeSeriesPoint]:
    """
    Convert a pandas Series to a list of TimeSeriesPoint dicts.

    Uses vectorized operations for performance.
    """
    # Drop NaN values
    valid_mask = series.notna()
    valid_series = series[valid_mask]
    valid_timestamps = timestamps[valid_mask]

    # Vectorized rounding
    rounded_values: np.ndarray[Any, np.dtype[np.floating[Any]]] = np.round(
        valid_series.values, decimals
    )

    # Convert timestamps to ISO strings
    ts_strings: np.ndarray[Any, np.dtype[np.str_]] = valid_timestamps.dt.strftime(
        "%Y-%m-%dT%H:%M:%S"
    ).values

    # Build list using zip (faster than iterrows)
    return [
        {"timestamp": str(ts), "value": float(val)}
        for ts, val in zip(ts_strings, rounded_values)
    ]


def calculate_sma(
    df: pd.DataFrame,
    period: int = 20,
    column: str = "close",
) -> SMAResult:
    """
    Calculate Simple Moving Average.

    Formula: SMA = sum(close[i] for i in range(period)) / period

    Args:
        df: Normalized DataFrame with 'close' and 'timestamp' columns
        period: Number of periods for the average
        column: Column to calculate SMA on (default: close)

    Returns:
        SMAResult dictionary with current value and time series
    """
    prices: pd.Series[float] = df[column]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Vectorized rolling mean
    sma: pd.Series[float] = prices.rolling(window=period, min_periods=period).mean()

    current_value: float = float(sma.iloc[-1]) if not pd.isna(sma.iloc[-1]) else 0.0

    return {
        "period": period,
        "current": round(current_value, 2),
        "series": _series_to_list(sma, timestamps),
    }


def calculate_ema(
    df: pd.DataFrame,
    period: int = 20,
    column: str = "close",
) -> SMAResult:
    """
    Calculate Exponential Moving Average.

    Formula: EMA = price * k + EMA_prev * (1 - k), where k = 2 / (period + 1)

    Args:
        df: Normalized DataFrame
        period: EMA period
        column: Column to calculate EMA on

    Returns:
        SMAResult dictionary (same structure as SMA)
    """
    prices: pd.Series[float] = df[column]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Vectorized EMA using pandas ewm
    ema: pd.Series[float] = prices.ewm(
        span=period, adjust=False, min_periods=period
    ).mean()

    current_value: float = float(ema.iloc[-1]) if not pd.isna(ema.iloc[-1]) else 0.0

    return {
        "period": period,
        "current": round(current_value, 2),
        "series": _series_to_list(ema, timestamps),
    }


def calculate_rsi(
    df: pd.DataFrame,
    period: int = 14,
    oversold: float = 30.0,
    overbought: float = 70.0,
) -> RSIResult:
    """
    Calculate Relative Strength Index.

    Formula:
        RS = avg_gain / avg_loss
        RSI = 100 - (100 / (1 + RS))

    Uses Wilder's smoothing method (exponential moving average).

    Args:
        df: Normalized DataFrame
        period: RSI period (default 14)
        oversold: Oversold threshold (default 30)
        overbought: Overbought threshold (default 70)

    Returns:
        RSIResult dictionary with signal classification
    """
    close: pd.Series[float] = df["close"]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Calculate price changes (vectorized)
    delta: pd.Series[float] = close.diff()

    # Separate gains and losses using vectorized where
    gains: pd.Series[float] = delta.where(delta > 0, 0.0)
    losses: pd.Series[float] = (-delta).where(delta < 0, 0.0)

    # Wilder's smoothing (exponential moving average)
    # alpha = 1/period for Wilder's smoothing
    avg_gains: pd.Series[float] = gains.ewm(
        alpha=1 / period, min_periods=period, adjust=False
    ).mean()
    avg_losses: pd.Series[float] = losses.ewm(
        alpha=1 / period, min_periods=period, adjust=False
    ).mean()

    # Calculate RS and RSI (vectorized)
    rs: pd.Series[float] = avg_gains / avg_losses
    rsi: pd.Series[float] = 100.0 - (100.0 / (1.0 + rs))

    # Handle division by zero (when avg_losses is 0)
    rsi = rsi.replace([np.inf, -np.inf], np.nan)

    # Get current value
    current_value: float = float(rsi.iloc[-1]) if not pd.isna(rsi.iloc[-1]) else 50.0

    # Determine signal
    signal: RSISignal
    if current_value <= oversold:
        signal = "OVERSOLD"
    elif current_value >= overbought:
        signal = "OVERBOUGHT"
    else:
        signal = "NEUTRAL"

    return {
        "period": period,
        "current": round(current_value, 2),
        "signal": signal,
        "series": _series_to_list(rsi, timestamps),
    }


def calculate_macd(
    df: pd.DataFrame,
    fast_period: int = 12,
    slow_period: int = 26,
    signal_period: int = 9,
) -> MACDResult:
    """
    Calculate Moving Average Convergence Divergence.

    Formula:
        MACD Line = EMA(fast) - EMA(slow)
        Signal Line = EMA(MACD Line, signal_period)
        Histogram = MACD Line - Signal Line

    Args:
        df: Normalized DataFrame
        fast_period: Fast EMA period (default 12)
        slow_period: Slow EMA period (default 26)
        signal_period: Signal line period (default 9)

    Returns:
        MACDResult dictionary with trend classification
    """
    close: pd.Series[float] = df["close"]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Calculate EMAs (vectorized)
    ema_fast: pd.Series[float] = close.ewm(span=fast_period, adjust=False).mean()
    ema_slow: pd.Series[float] = close.ewm(span=slow_period, adjust=False).mean()

    # MACD line
    macd_line: pd.Series[float] = ema_fast - ema_slow

    # Signal line
    signal_line: pd.Series[float] = macd_line.ewm(
        span=signal_period, adjust=False
    ).mean()

    # Histogram
    histogram: pd.Series[float] = macd_line - signal_line

    # Get current values
    current_macd: float = float(macd_line.iloc[-1])
    current_signal: float = float(signal_line.iloc[-1])
    current_histogram: float = float(histogram.iloc[-1])

    # Determine trend
    trend: TrendSignal
    if current_histogram > 0 and current_macd > current_signal:
        trend = "BULLISH"
    elif current_histogram < 0 and current_macd < current_signal:
        trend = "BEARISH"
    else:
        trend = "NEUTRAL"

    # Build series (only valid data points)
    valid_start: int = slow_period + signal_period - 1

    series_data: list[MACDSeriesPoint] = []
    for i in range(valid_start, len(close)):
        ts = timestamps.iloc[i]
        if isinstance(ts, pd.Timestamp):
            series_data.append(
                {
                    "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
                    "macd": round(float(macd_line.iloc[i]), 4),
                    "signal": round(float(signal_line.iloc[i]), 4),
                    "histogram": round(float(histogram.iloc[i]), 4),
                }
            )

    return {
        "fastPeriod": fast_period,
        "slowPeriod": slow_period,
        "signalPeriod": signal_period,
        "current": {
            "macd": round(current_macd, 4),
            "signal": round(current_signal, 4),
            "histogram": round(current_histogram, 4),
        },
        "trend": trend,
        "series": series_data,
    }


def calculate_bollinger_bands(
    df: pd.DataFrame,
    period: int = 20,
    std_dev: float = 2.0,
) -> BollingerResult:
    """
    Calculate Bollinger Bands.

    Formula:
        Middle Band = SMA(close, period)
        Upper Band = Middle + (std_dev * standard_deviation)
        Lower Band = Middle - (std_dev * standard_deviation)
        Bandwidth = (Upper - Lower) / Middle * 100
        %B = (Price - Lower) / (Upper - Lower)

    Args:
        df: Normalized DataFrame
        period: Moving average period (default 20)
        std_dev: Number of standard deviations (default 2.0)

    Returns:
        BollingerResult dictionary with bandwidth and %B
    """
    close: pd.Series[float] = df["close"]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Calculate middle band (SMA)
    middle: pd.Series[float] = close.rolling(window=period, min_periods=period).mean()

    # Calculate rolling standard deviation
    rolling_std: pd.Series[float] = close.rolling(
        window=period, min_periods=period
    ).std()

    # Calculate bands (vectorized)
    upper: pd.Series[float] = middle + (rolling_std * std_dev)
    lower: pd.Series[float] = middle - (rolling_std * std_dev)

    # Get current values
    current_price: float = float(close.iloc[-1])
    current_upper: float = float(upper.iloc[-1])
    current_middle: float = float(middle.iloc[-1])
    current_lower: float = float(lower.iloc[-1])

    # Calculate bandwidth and %B
    bandwidth: float = (
        (current_upper - current_lower) / current_middle * 100
        if current_middle != 0
        else 0.0
    )
    band_width: float = current_upper - current_lower
    percent_b: float = (
        (current_price - current_lower) / band_width if band_width != 0 else 0.5
    )

    # Build series
    series_data: list[BollingerSeriesPoint] = []
    for i in range(period - 1, len(close)):
        ts = timestamps.iloc[i]
        if isinstance(ts, pd.Timestamp) and not pd.isna(upper.iloc[i]):
            series_data.append(
                {
                    "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
                    "upper": round(float(upper.iloc[i]), 2),
                    "middle": round(float(middle.iloc[i]), 2),
                    "lower": round(float(lower.iloc[i]), 2),
                }
            )

    return {
        "period": period,
        "stdDev": std_dev,
        "current": {
            "upper": round(current_upper, 2),
            "middle": round(current_middle, 2),
            "lower": round(current_lower, 2),
            "bandwidth": round(bandwidth, 2),
            "percentB": round(percent_b, 4),
        },
        "series": series_data,
    }


def calculate_atr(
    df: pd.DataFrame,
    period: int = 14,
) -> SMAResult:
    """
    Calculate Average True Range.

    Formula:
        True Range = max(high - low, abs(high - prev_close), abs(low - prev_close))
        ATR = SMA(True Range, period)

    Args:
        df: Normalized DataFrame with high, low, close columns
        period: ATR period (default 14)

    Returns:
        SMAResult dictionary
    """
    high: pd.Series[float] = df["high"]
    low: pd.Series[float] = df["low"]
    close: pd.Series[float] = df["close"]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Calculate True Range components (vectorized)
    tr1: pd.Series[float] = high - low
    tr2: pd.Series[float] = (high - close.shift()).abs()
    tr3: pd.Series[float] = (low - close.shift()).abs()

    # True Range is the max of the three
    true_range: pd.Series[float] = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)

    # ATR is the rolling mean of True Range
    atr: pd.Series[float] = true_range.rolling(window=period, min_periods=period).mean()

    current_value: float = float(atr.iloc[-1]) if not pd.isna(atr.iloc[-1]) else 0.0

    return {
        "period": period,
        "current": round(current_value, 2),
        "series": _series_to_list(atr, timestamps),
    }


def calculate_obv(df: pd.DataFrame) -> SMAResult:
    """
    Calculate On-Balance Volume.

    Formula:
        If close > prev_close: OBV = prev_OBV + volume
        If close < prev_close: OBV = prev_OBV - volume
        If close = prev_close: OBV = prev_OBV

    Args:
        df: Normalized DataFrame with close and volume columns

    Returns:
        SMAResult dictionary (period=0 since OBV has no period)
    """
    close: pd.Series[float] = df["close"]
    volume: pd.Series[int] = df["volume"]
    timestamps: pd.Series[pd.Timestamp] = df["timestamp"]

    # Calculate price direction (vectorized)
    # 1 if price went up, -1 if down, 0 if unchanged
    direction: pd.Series[float] = np.sign(close.diff())

    # OBV is cumulative sum of volume * direction
    obv: pd.Series[float] = (volume * direction).cumsum()

    current_value: int = int(obv.iloc[-1]) if not pd.isna(obv.iloc[-1]) else 0

    # For OBV, we convert to int values
    series_data: list[TimeSeriesPoint] = []
    for ts, val in zip(timestamps, obv):
        if isinstance(ts, pd.Timestamp) and not pd.isna(val):
            series_data.append(
                {
                    "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
                    "value": int(val),
                }
            )

    return {
        "period": 0,  # OBV doesn't have a period
        "current": current_value,
        "series": series_data,
    }


# Type for indicator results
IndicatorResult = (
    RSIResult | SMAResult | MACDResult | BollingerResult
)


def calculate_all_indicators(
    df: pd.DataFrame,
    indicators: list[str],
    rsi_period: int = 14,
    macd_fast: int = 12,
    macd_slow: int = 26,
    macd_signal: int = 9,
    bb_period: int = 20,
    bb_std: float = 2.0,
    sma_period: int = 20,
    ema_period: int = 20,
    atr_period: int = 14,
) -> dict[str, IndicatorResult]:
    """
    Calculate multiple indicators in one pass.

    This is more efficient than calling individual functions
    when you need multiple indicators.

    Args:
        df: Normalized DataFrame
        indicators: List of indicator names to calculate
        *_period: Various period parameters

    Returns:
        Dictionary mapping indicator names to their results
    """
    results: dict[str, IndicatorResult] = {}

    indicator_set: set[str] = {ind.lower() for ind in indicators}

    if "rsi" in indicator_set:
        results["rsi"] = calculate_rsi(df, period=rsi_period)

    if "sma" in indicator_set:
        results["sma"] = calculate_sma(df, period=sma_period)

    if "ema" in indicator_set:
        results["ema"] = calculate_ema(df, period=ema_period)

    if "macd" in indicator_set:
        results["macd"] = calculate_macd(
            df,
            fast_period=macd_fast,
            slow_period=macd_slow,
            signal_period=macd_signal,
        )

    if "bollinger" in indicator_set:
        results["bollinger"] = calculate_bollinger_bands(
            df,
            period=bb_period,
            std_dev=bb_std,
        )

    if "atr" in indicator_set:
        results["atr"] = calculate_atr(df, period=atr_period)

    if "obv" in indicator_set:
        results["obv"] = calculate_obv(df)

    return results
