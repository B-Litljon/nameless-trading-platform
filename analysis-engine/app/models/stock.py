"""Stock data models."""

from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, Field


MarketState = Literal["PRE", "REGULAR", "POST", "CLOSED"]
Interval = Literal["1m", "5m", "15m", "1h", "1d", "1wk", "1mo"]


class Quote(BaseModel):
    """Current stock quote."""

    symbol: str
    price: float
    open: float
    high: float
    low: float
    close: float
    volume: int
    previous_close: float = Field(alias="previousClose")
    change: float
    change_percent: float = Field(alias="changePercent")
    timestamp: datetime
    market_state: MarketState = Field(alias="marketState")

    class Config:
        populate_by_name = True


class OHLCV(BaseModel):
    """OHLCV candle data."""

    timestamp: datetime
    open: float
    high: float
    low: float
    close: float
    volume: int


class HistoryData(BaseModel):
    """Historical price data."""

    symbol: str
    interval: str
    candles: list[OHLCV]


class QuoteResponse(BaseModel):
    """API response for quote endpoint."""

    success: bool = True
    data: Quote


class HistoryResponse(BaseModel):
    """API response for history endpoint."""

    success: bool = True
    data: HistoryData
