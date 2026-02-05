"""RSI (Relative Strength Index) calculation."""

from typing import Literal

import pandas as pd
import numpy as np


RSISignal = Literal["OVERSOLD", "NEUTRAL", "OVERBOUGHT"]


def calculate_rsi(
    close_prices: pd.Series,
    period: int = 14,
    oversold: float = 30.0,
    overbought: float = 70.0,
) -> dict:
    """
    Calculate RSI (Relative Strength Index).

    Args:
        close_prices: Series of closing prices
        period: RSI period (default 14)
        oversold: Oversold threshold (default 30)
        overbought: Overbought threshold (default 70)

    Returns:
        Dictionary with RSI data
    """
    # Calculate price changes
    delta = close_prices.diff()

    # Separate gains and losses
    gains = delta.where(delta > 0, 0.0)
    losses = (-delta).where(delta < 0, 0.0)

    # Calculate average gains and losses using exponential moving average
    avg_gains = gains.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()
    avg_losses = losses.ewm(alpha=1 / period, min_periods=period, adjust=False).mean()

    # Calculate RS and RSI
    rs = avg_gains / avg_losses
    rsi = 100.0 - (100.0 / (1.0 + rs))

    # Handle edge cases
    rsi = rsi.replace([np.inf, -np.inf], np.nan)

    # Get current value
    current_value = float(rsi.iloc[-1]) if not pd.isna(rsi.iloc[-1]) else 50.0

    # Determine signal
    signal: RSISignal
    if current_value <= oversold:
        signal = "OVERSOLD"
    elif current_value >= overbought:
        signal = "OVERBOUGHT"
    else:
        signal = "NEUTRAL"

    # Build series data
    series_data = []
    for idx, value in rsi.dropna().items():
        if isinstance(idx, pd.Timestamp):
            series_data.append({
                "timestamp": idx.isoformat(),
                "value": round(float(value), 2),
            })

    return {
        "period": period,
        "current": round(current_value, 2),
        "signal": signal,
        "series": series_data,
    }
