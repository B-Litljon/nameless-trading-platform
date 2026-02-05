"""
Stock data endpoints using the Factory pattern.

All endpoints use the configured data provider, which can be
hot-swapped via the DATA_PROVIDER environment variable.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.api.deps import get_data_provider
from app.core.exceptions import ProviderError, SymbolNotFoundError
from app.data.interfaces import Period, Timeframe


router = APIRouter(prefix="/stock", tags=["stock"])


class BatchQuotesRequest(BaseModel):
    """Request body for batch quotes endpoint."""

    symbols: list[str]


def _format_error(error: Exception) -> dict[str, str]:
    """Format error for API response."""
    if isinstance(error, SymbolNotFoundError):
        return {"code": "SYMBOL_NOT_FOUND", "message": str(error)}
    elif isinstance(error, ProviderError):
        return {"code": "PROVIDER_ERROR", "message": str(error)}
    else:
        return {"code": "INTERNAL_ERROR", "message": str(error)}


def _timeframe_from_string(s: str) -> Timeframe:
    """Convert string to Timeframe enum."""
    mapping: dict[str, Timeframe] = {
        "1m": Timeframe.MINUTE_1,
        "5m": Timeframe.MINUTE_5,
        "15m": Timeframe.MINUTE_15,
        "30m": Timeframe.MINUTE_30,
        "1h": Timeframe.HOUR_1,
        "4h": Timeframe.HOUR_4,
        "1d": Timeframe.DAY_1,
        "1wk": Timeframe.WEEK_1,
        "1mo": Timeframe.MONTH_1,
    }
    return mapping.get(s, Timeframe.DAY_1)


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
    return mapping.get(s, Period.YEAR_1)


@router.get("/{symbol}/quote")
async def get_quote(symbol: str) -> dict[str, Any]:
    """
    Get current quote for a symbol.

    The data provider is determined by the DATA_PROVIDER environment variable.
    """
    provider = get_data_provider()

    try:
        quote = await provider.fetch_quote(symbol)

        # Convert dataclass to dict for JSON response
        return {
            "success": True,
            "data": {
                "symbol": quote.symbol,
                "price": quote.price,
                "open": quote.open,
                "high": quote.high,
                "low": quote.low,
                "close": quote.close,
                "volume": quote.volume,
                "previousClose": quote.previous_close,
                "change": quote.change,
                "changePercent": quote.change_percent,
                "timestamp": quote.timestamp.isoformat(),
                "marketState": quote.market_state,
            },
        }

    except SymbolNotFoundError as e:
        raise HTTPException(status_code=404, detail=_format_error(e)) from e
    except ProviderError as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e


@router.get("/{symbol}/history")
async def get_history(
    symbol: str,
    interval: str = Query(default="1d", regex="^(1m|5m|15m|30m|1h|4h|1d|1wk|1mo)$"),
    period: str = Query(default="1y", regex="^(1d|5d|1mo|3mo|6mo|1y|2y|5y|max)$"),
    start: str | None = Query(default=None, description="Start date (YYYY-MM-DD)"),
    end: str | None = Query(default=None, description="End date (YYYY-MM-DD)"),
) -> dict[str, Any]:
    """
    Get historical OHLCV candle data for a symbol.

    The DataFrame is guaranteed to have normalized columns:
    timestamp, open, high, low, close, volume
    """
    provider = get_data_provider()

    try:
        # Parse dates if provided
        start_dt: datetime | None = datetime.fromisoformat(start) if start else None
        end_dt: datetime | None = datetime.fromisoformat(end) if end else None

        # Fetch candles using the provider
        df = await provider.fetch_candles(
            ticker=symbol,
            timeframe=_timeframe_from_string(interval),
            period=_period_from_string(period) if not (start_dt and end_dt) else None,
            start=start_dt,
            end=end_dt,
        )

        # Convert DataFrame to list of candles
        candles: list[dict[str, Any]] = []
        for _, row in df.iterrows():
            candles.append(
                {
                    "timestamp": row["timestamp"].isoformat(),
                    "open": round(float(row["open"]), 2),
                    "high": round(float(row["high"]), 2),
                    "low": round(float(row["low"]), 2),
                    "close": round(float(row["close"]), 2),
                    "volume": int(row["volume"]),
                }
            )

        return {
            "success": True,
            "data": {
                "symbol": symbol.upper(),
                "interval": interval,
                "candles": candles,
            },
        }

    except SymbolNotFoundError as e:
        raise HTTPException(status_code=404, detail=_format_error(e)) from e
    except ProviderError as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e


@router.get("/search")
async def search_symbols(
    q: str = Query(..., min_length=1, max_length=50),
) -> dict[str, Any]:
    """Search for symbols matching a query."""
    provider = get_data_provider()

    try:
        results = await provider.search(q)
        # Convert SearchResult objects to dicts
        return {
            "success": True,
            "data": [result.to_dict() for result in results],
        }
    except Exception:
        # Search failures shouldn't crash, return empty
        return {"success": True, "data": []}


@router.post("/batch/quotes")
async def get_batch_quotes(body: BatchQuotesRequest) -> dict[str, Any]:
    """
    Get quotes for multiple symbols in a single request.

    Useful for watchlist updates.
    """
    symbols = body.symbols

    if not symbols:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_PARAMETERS",
                "message": "symbols array is required",
            },
        )

    if len(symbols) > 50:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "INVALID_PARAMETERS",
                "message": "Maximum 50 symbols allowed",
            },
        )

    provider = get_data_provider()
    quotes: dict[str, dict[str, Any]] = {}
    errors: dict[str, str] = {}

    for symbol in symbols:
        try:
            quote = await provider.fetch_quote(symbol)
            quotes[symbol.upper()] = {
                "symbol": quote.symbol,
                "price": quote.price,
                "open": quote.open,
                "high": quote.high,
                "low": quote.low,
                "close": quote.close,
                "volume": quote.volume,
                "previousClose": quote.previous_close,
                "change": quote.change,
                "changePercent": quote.change_percent,
                "timestamp": quote.timestamp.isoformat(),
                "marketState": quote.market_state,
            }
        except Exception as e:
            errors[symbol.upper()] = str(e)

    return {
        "success": True,
        "data": quotes,
        "errors": errors if errors else None,
    }
