"""
Technical analysis endpoints using vectorized calculations.

All indicator calculations use pure Pandas/NumPy vectorization
for optimal performance.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter, HTTPException, Query

from app.analysis import calculate_all_indicators
from app.api.deps import get_data_provider
from app.core.exceptions import ProviderError, SymbolNotFoundError
from app.data.interfaces import Period, Timeframe


router = APIRouter(prefix="/stock", tags=["technical"])


def _format_error(error: Exception) -> dict[str, str]:
    """Format error for API response."""
    if isinstance(error, SymbolNotFoundError):
        return {"code": "SYMBOL_NOT_FOUND", "message": str(error)}
    elif isinstance(error, ProviderError):
        return {"code": "PROVIDER_ERROR", "message": str(error)}
    else:
        return {"code": "INTERNAL_ERROR", "message": str(error)}


def _period_from_string(s: str) -> Period:
    """Convert string to Period enum."""
    mapping: dict[str, Period] = {
        "1d": Period.DAY_1,
        "5d": Period.DAY_5,
        "1mo": Period.MONTH_1,
        "3mo": Period.MONTH_3,
        "6mo": Period.MONTH_6,
        "1y": Period.YEAR_1,
        "2y": Period.YEAR_2,
        "5y": Period.YEAR_5,
        "max": Period.MAX,
    }
    return mapping.get(s, Period.MONTH_6)


@router.get("/{symbol}/technical")
async def get_technical_indicators(
    symbol: str,
    indicators: str = Query(..., description="Comma-separated list of indicators"),
    period: str = Query(default="6mo", description="Historical data period"),
    rsi_period: int = Query(default=14, ge=1, le=100, description="RSI period"),
    macd_fast: int = Query(default=12, ge=1, le=100, description="MACD fast period"),
    macd_slow: int = Query(default=26, ge=1, le=100, description="MACD slow period"),
    macd_signal: int = Query(default=9, ge=1, le=100, description="MACD signal period"),
    bb_period: int = Query(default=20, ge=1, le=100, description="Bollinger Bands period"),
    bb_std: float = Query(default=2.0, ge=0.1, le=5.0, description="Bollinger Bands std dev"),
    sma_period: int = Query(default=20, ge=1, le=200, description="SMA period"),
    ema_period: int = Query(default=20, ge=1, le=200, description="EMA period"),
    atr_period: int = Query(default=14, ge=1, le=100, description="ATR period"),
) -> dict[str, Any]:
    """
    Calculate technical indicators for a symbol.

    Available indicators: rsi, sma, ema, macd, bollinger, atr, obv

    The calculation pipeline:
    1. Fetch candles using the configured data provider (Factory pattern)
    2. Normalize the DataFrame to standard columns
    3. Run vectorized indicator calculations (Pandas/NumPy)
    4. Return JSON-serializable results
    """
    # Parse and validate indicators
    indicator_list: list[str] = [i.strip().lower() for i in indicators.split(",")]

    valid_indicators: set[str] = {"rsi", "sma", "ema", "macd", "bollinger", "atr", "obv"}
    invalid: set[str] = set(indicator_list) - valid_indicators

    if invalid:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_PARAMETERS",
                "message": f"Invalid indicators: {', '.join(invalid)}. "
                f"Valid: {', '.join(valid_indicators)}",
            },
        )

    provider = get_data_provider()

    try:
        # Step 1: Fetch normalized candles from provider
        df = await provider.fetch_candles(
            ticker=symbol,
            timeframe=Timeframe.DAY_1,
            period=_period_from_string(period),
        )

        if df.empty:
            raise SymbolNotFoundError(symbol)

        # Step 2: Calculate all requested indicators (vectorized)
        indicator_results = calculate_all_indicators(
            df=df,
            indicators=indicator_list,
            rsi_period=rsi_period,
            macd_fast=macd_fast,
            macd_slow=macd_slow,
            macd_signal=macd_signal,
            bb_period=bb_period,
            bb_std=bb_std,
            sma_period=sma_period,
            ema_period=ema_period,
            atr_period=atr_period,
        )

        # Step 3: Return structured response
        return {
            "success": True,
            "data": {
                "symbol": symbol.upper(),
                "calculatedAt": datetime.now().isoformat(),
                "dataPoints": len(df),
                "provider": provider.name,
                "indicators": indicator_results,
            },
        }

    except SymbolNotFoundError as e:
        raise HTTPException(status_code=404, detail=_format_error(e)) from e
    except ProviderError as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
