"""Bollinger Bands calculation."""

import pandas as pd


def calculate_bollinger_bands(
    close_prices: pd.Series,
    period: int = 20,
    std_dev: float = 2.0,
) -> dict:
    """
    Calculate Bollinger Bands.

    Args:
        close_prices: Series of closing prices
        period: Moving average period (default 20)
        std_dev: Number of standard deviations (default 2.0)

    Returns:
        Dictionary with Bollinger Bands data
    """
    # Calculate middle band (SMA)
    middle_band = close_prices.rolling(window=period).mean()

    # Calculate standard deviation
    rolling_std = close_prices.rolling(window=period).std()

    # Calculate upper and lower bands
    upper_band = middle_band + (rolling_std * std_dev)
    lower_band = middle_band - (rolling_std * std_dev)

    # Get current values
    current_price = float(close_prices.iloc[-1])
    current_upper = float(upper_band.iloc[-1])
    current_middle = float(middle_band.iloc[-1])
    current_lower = float(lower_band.iloc[-1])

    # Calculate bandwidth: (Upper - Lower) / Middle * 100
    bandwidth = ((current_upper - current_lower) / current_middle) * 100 if current_middle != 0 else 0

    # Calculate %B: (Price - Lower) / (Upper - Lower)
    band_width = current_upper - current_lower
    percent_b = ((current_price - current_lower) / band_width) if band_width != 0 else 0.5

    # Build series data
    series_data = []
    for i in range(period - 1, len(close_prices)):
        idx = close_prices.index[i]
        if isinstance(idx, pd.Timestamp):
            series_data.append({
                "timestamp": idx.isoformat(),
                "upper": round(float(upper_band.iloc[i]), 2),
                "middle": round(float(middle_band.iloc[i]), 2),
                "lower": round(float(lower_band.iloc[i]), 2),
            })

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
