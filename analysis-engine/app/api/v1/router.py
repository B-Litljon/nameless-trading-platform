"""API v1 router."""

from __future__ import annotations

from fastapi import APIRouter

from .stock import router as stock_router
from .technical import router as technical_router
from .fundamental import router as fundamental_router


router = APIRouter(prefix="/api/v1")

# Include all routers
router.include_router(stock_router)
router.include_router(technical_router)
router.include_router(fundamental_router)
