"""
Fundamental data endpoints using the Factory pattern.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException

from app.api.deps import get_data_provider
from app.core.exceptions import ProviderError, SymbolNotFoundError


router = APIRouter(prefix="/stock", tags=["fundamental"])


def _format_error(error: Exception) -> dict[str, str]:
    """Format error for API response."""
    if isinstance(error, SymbolNotFoundError):
        return {"code": "SYMBOL_NOT_FOUND", "message": str(error)}
    elif isinstance(error, ProviderError):
        return {"code": "PROVIDER_ERROR", "message": str(error)}
    else:
        return {"code": "INTERNAL_ERROR", "message": str(error)}


@router.get("/{symbol}/fundamental")
async def get_fundamentals(symbol: str) -> dict[str, Any]:
    """
    Get fundamental data for a symbol.

    Note: Fundamental data availability varies by provider.
    - YFinance: Full fundamentals available
    - Polygon: Basic fundamentals (paid tier for full)
    - Alpaca: Limited fundamentals
    """
    provider = get_data_provider()

    try:
        fundamentals = await provider.fetch_fundamentals(symbol)

        return {
            "success": True,
            "data": {
                "symbol": fundamentals.symbol,
                "name": fundamentals.name,
                "sector": fundamentals.sector,
                "industry": fundamentals.industry,
                "marketCap": fundamentals.market_cap,
                "peRatio": fundamentals.pe_ratio,
                "forwardPE": fundamentals.forward_pe,
                "pegRatio": fundamentals.peg_ratio,
                "eps": fundamentals.eps,
                "dividend": fundamentals.dividend,
                "dividendYield": fundamentals.dividend_yield,
                "beta": fundamentals.beta,
                "fiftyTwoWeekHigh": fundamentals.fifty_two_week_high,
                "fiftyTwoWeekLow": fundamentals.fifty_two_week_low,
                "averageVolume": fundamentals.average_volume,
                "sharesOutstanding": fundamentals.shares_outstanding,
                "bookValue": fundamentals.book_value,
                "priceToBook": fundamentals.price_to_book,
            },
        }

    except SymbolNotFoundError as e:
        raise HTTPException(status_code=404, detail=_format_error(e)) from e
    except ProviderError as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
    except Exception as e:
        raise HTTPException(status_code=500, detail=_format_error(e)) from e
