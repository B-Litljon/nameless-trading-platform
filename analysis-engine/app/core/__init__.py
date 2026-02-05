"""
Core module with result pattern and exceptions.

This module provides foundational types used throughout the application:
- Result pattern for explicit error handling
- Custom exceptions for domain-specific errors
"""

from __future__ import annotations

from .result import Result, Ok, Err, ok, err, is_ok, is_err
from .exceptions import (
    AnalysisError,
    SymbolNotFoundError,
    ProviderError,
    InvalidParametersError,
    RateLimitError,
    ConfigurationError,
)

__all__ = [
    # Result pattern
    "Result",
    "Ok",
    "Err",
    "ok",
    "err",
    "is_ok",
    "is_err",
    # Exceptions
    "AnalysisError",
    "SymbolNotFoundError",
    "ProviderError",
    "InvalidParametersError",
    "RateLimitError",
    "ConfigurationError",
]
