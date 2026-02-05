"""Fundamental data models."""

from typing import Optional

from pydantic import BaseModel, Field


class Fundamentals(BaseModel):
    """Fundamental data for a stock."""

    symbol: str
    name: str
    sector: Optional[str] = None
    industry: Optional[str] = None
    market_cap: int = Field(alias="marketCap")
    pe_ratio: Optional[float] = Field(None, alias="peRatio")
    forward_pe: Optional[float] = Field(None, alias="forwardPE")
    peg_ratio: Optional[float] = Field(None, alias="pegRatio")
    eps: Optional[float] = None
    dividend: Optional[float] = None
    dividend_yield: Optional[float] = Field(None, alias="dividendYield")
    beta: Optional[float] = None
    fifty_two_week_high: float = Field(alias="fiftyTwoWeekHigh")
    fifty_two_week_low: float = Field(alias="fiftyTwoWeekLow")
    average_volume: int = Field(alias="averageVolume")
    shares_outstanding: int = Field(alias="sharesOutstanding")
    book_value: Optional[float] = Field(None, alias="bookValue")
    price_to_book: Optional[float] = Field(None, alias="priceToBook")

    class Config:
        populate_by_name = True


class FundamentalResponse(BaseModel):
    """API response for fundamental data."""

    success: bool = True
    data: Fundamentals
