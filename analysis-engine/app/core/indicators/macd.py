"""MACD (Moving Average Convergence Divergence) calculation."""

from typing import Literal

import pandas as pd


TrendSignal = Literal["BULLISH", "BEARISH", "NEUTRAL"]


def calculate_macd(
    close_prices: pd.Series,
    fast_period: int = 12,
    slow_period: int = 26,
    signal_period: int = 9,
) -> dict:
    """
    Calculate MACD (Moving Average Convergence Divergence).

    Args:
        close_prices: Series of closing prices
        fast_period: Fast EMA period (default 12)
        slow_period: Slow EMA period (default 26)
        signal_period: Signal line period (default 9)

    Returns:
        Dictionary with MACD data
    """
    # Calculate EMAs
    ema_fast = close_prices.ewm(span=fast_period, adjust=False).mean()
    ema_slow = close_prices.ewm(span=slow_period, adjust=False).mean()

    # Calculate MACD line
    macd_line = ema_fast - ema_slow

    # Calculate signal line
    signal_line = macd_line.ewm(span=signal_period, adjust=False).mean()

    # Calculate histogram
    histogram = macd_line - signal_line

    # Get current values
    current_macd = float(macd_line.iloc[-1])
    current_signal = float(signal_line.iloc[-1])
    current_histogram = float(histogram.iloc[-1])

    # Determine trend
    trend: TrendSignal
    if current_histogram > 0 and current_macd > current_signal:
        trend = "BULLISH"
    elif current_histogram < 0 and current_macd < current_signal:
        trend = "BEARISH"
    else:
        trend = "NEUTRAL"

    # Build series data
    series_data = []
    # Only include data after slow_period to have valid values
    valid_start = slow_period + signal_period - 1
    
    for i in range(valid_start, len(close_prices)):
        idx = close_prices.index[i]
        if isinstance(idx, pd.Timestamp):
            series_data.append({
                "timestamp": idx.isoformat(),
                "macd": round(float(macd_line.iloc[i]), 4),
                "signal": round(float(signal_line.iloc[i]), 4),
                "histogram": round(float(histogram.iloc[i]), 4),
            })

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
