"""Technical analysis models."""

from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, Field


RSISignal = Literal["OVERSOLD", "NEUTRAL", "OVERBOUGHT"]
TrendSignal = Literal["BULLISH", "BEARISH", "NEUTRAL"]


class TimeSeriesPoint(BaseModel):
    """Single point in a time series."""

    timestamp: datetime
    value: float


class RSIData(BaseModel):
    """RSI indicator data."""

    period: int
    current: float
    signal: RSISignal
    series: list[TimeSeriesPoint]


class MACDPoint(BaseModel):
    """MACD data point."""

    timestamp: datetime
    macd: float
    signal: float
    histogram: float


class MACDCurrent(BaseModel):
    """Current MACD values."""

    macd: float
    signal: float
    histogram: float


class MACDData(BaseModel):
    """MACD indicator data."""

    fast_period: int = Field(alias="fastPeriod")
    slow_period: int = Field(alias="slowPeriod")
    signal_period: int = Field(alias="signalPeriod")
    current: MACDCurrent
    trend: TrendSignal
    series: list[MACDPoint]

    class Config:
        populate_by_name = True


class BollingerPoint(BaseModel):
    """Bollinger Bands data point."""

    timestamp: datetime
    upper: float
    middle: float
    lower: float


class BollingerCurrent(BaseModel):
    """Current Bollinger Bands values."""

    upper: float
    middle: float
    lower: float
    bandwidth: float
    percent_b: float = Field(alias="percentB")

    class Config:
        populate_by_name = True


class BollingerData(BaseModel):
    """Bollinger Bands indicator data."""

    period: int
    std_dev: float = Field(alias="stdDev")
    current: BollingerCurrent
    series: list[BollingerPoint]

    class Config:
        populate_by_name = True


class SeriesData(BaseModel):
    """Simple series data (SMA, EMA, etc.)."""

    period: int
    current: float
    series: list[TimeSeriesPoint]


class TechnicalIndicators(BaseModel):
    """Container for all technical indicators."""

    rsi: Optional[RSIData] = None
    macd: Optional[MACDData] = None
    bollinger: Optional[BollingerData] = None
    sma: Optional[SeriesData] = None
    ema: Optional[SeriesData] = None
    atr: Optional[SeriesData] = None
    obv: Optional[SeriesData] = None


class TechnicalResponse(BaseModel):
    """API response for technical analysis."""

    success: bool = True
    data: dict  # Contains symbol, calculatedAt, and indicators
