"""
Nexus Analysis Engine - FastAPI Application

This is the main entry point for the stock analysis microservice.
It uses a Factory pattern for data providers, allowing hot-swapping
between YFinance (dev), Polygon (prod), and Alpaca (trading).

Environment Variables:
    DATA_PROVIDER: Which provider to use (yfinance, polygon, alpaca)
    HOST: Server host (default: 0.0.0.0)
    PORT: Server port (default: 8000)
    DEBUG: Enable debug mode (default: false)
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.deps import get_data_provider, get_provider_info
from app.api.v1.router import router as api_v1_router
from app.config import settings
from app.data import get_available_providers


# Create FastAPI app
app = FastAPI(
    title="Nexus Analysis Engine",
    description="""
Stock analysis microservice with technical indicators.

## Features
- **Multiple Data Providers**: YFinance (dev), Polygon (prod), Alpaca (trading)
- **Technical Indicators**: RSI, MACD, Bollinger Bands, SMA, EMA, ATR, OBV
- **Vectorized Calculations**: Pure Pandas/NumPy for performance
- **Normalized Data**: Consistent DataFrame schema across all providers

## Provider Configuration
Set the `DATA_PROVIDER` environment variable:
- `yfinance`: Free, best for development (default)
- `polygon`: Paid, real-time production data
- `alpaca`: Paid, trading integration
    """,
    version="0.2.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API router
app.include_router(api_v1_router)


@app.get("/", tags=["root"])
async def root() -> dict[str, str]:
    """Root endpoint with API information."""
    return {
        "name": "Nexus Analysis Engine",
        "version": "0.2.0",
        "docs": "/docs",
        "provider": get_data_provider().name,
    }


@app.get("/api/v1/health", tags=["health"])
async def health_check() -> dict[str, Any]:
    """
    Health check endpoint.

    Returns the current provider and its capabilities.
    """
    provider_info = get_provider_info()

    return {
        "success": True,
        "data": {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "provider": provider_info["name"],
            "capabilities": provider_info["capabilities"],
        },
    }


@app.get("/api/v1/providers", tags=["providers"])
async def list_providers() -> dict[str, Any]:
    """
    List all available data providers.

    Use this to understand what providers can be configured
    via the DATA_PROVIDER environment variable.
    """
    current = get_data_provider()
    available = get_available_providers()

    return {
        "success": True,
        "data": {
            "current": current.name,
            "available": available,
            "description": {
                "yfinance": "Free Yahoo Finance API - Best for development and EOD data",
                "polygon": "Polygon.io API - Real-time data for production (paid)",
                "alpaca": "Alpaca Markets API - Trading integration (paid)",
            },
        },
    }


@app.on_event("startup")
async def startup_event() -> None:
    """
    Application startup event.

    Initialize the data provider and log configuration.
    """
    logging.basicConfig(level=logging.INFO)
    logger = logging.getLogger(__name__)

    # Initialize provider (validates configuration)
    try:
        provider = get_data_provider()
        logger.info("Nexus Analysis Engine starting...")
        logger.info("Data provider: %s", provider.name)
        logger.info("Supports realtime: %s", provider.capabilities.supports_realtime)
        logger.info("Supports intraday: %s", provider.capabilities.supports_intraday)
    except Exception as e:
        logger.error("Failed to initialize provider: %s", e)
        # Fall back to yfinance
        logger.warning("Falling back to YFinance provider")


@app.on_event("shutdown")
async def shutdown_event() -> None:
    """
    Application shutdown event.

    Clean up resources (e.g., close HTTP clients for Polygon/Alpaca).
    """
    logger = logging.getLogger(__name__)
    logger.info("Nexus Analysis Engine shutting down...")

    # Close provider connections if needed
    provider = get_data_provider()
    if hasattr(provider, "close"):
        close_method = getattr(provider, "close")
        await close_method()


# Development server
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )
