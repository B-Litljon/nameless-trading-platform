"""
Custom exceptions for the analysis engine.

All exceptions inherit from AnalysisError and can be converted
to API error responses via to_dict().
"""

from __future__ import annotations

from typing import Any


class AnalysisError(Exception):
    """Base exception for all analysis errors."""

    def __init__(
        self,
        code: str,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        """
        Initialize an AnalysisError.

        Args:
            code: Error code for API responses (e.g., "SYMBOL_NOT_FOUND")
            message: Human-readable error message
            details: Additional context as key-value pairs
        """
        self.code = code
        self.message = message
        self.details: dict[str, Any] = details or {}
        super().__init__(message)

    def to_dict(self) -> dict[str, Any]:
        """Convert to API error response format."""
        return {
            "code": self.code,
            "message": self.message,
            "details": self.details,
        }

    def __repr__(self) -> str:
        return f"{self.__class__.__name__}(code={self.code!r}, message={self.message!r})"


class SymbolNotFoundError(AnalysisError):
    """Raised when a stock symbol cannot be found."""

    def __init__(self, symbol: str) -> None:
        """
        Initialize a SymbolNotFoundError.

        Args:
            symbol: The symbol that was not found
        """
        super().__init__(
            code="SYMBOL_NOT_FOUND",
            message=f"Symbol '{symbol}' not found",
            details={"symbol": symbol},
        )
        self.symbol = symbol


class ProviderError(AnalysisError):
    """Raised when the data provider encounters an error."""

    def __init__(self, provider: str, message: str) -> None:
        """
        Initialize a ProviderError.

        Args:
            provider: Name of the provider that failed
            message: Error message from the provider
        """
        super().__init__(
            code="PROVIDER_ERROR",
            message=f"Data provider error: {message}",
            details={"provider": provider, "original_message": message},
        )
        self.provider = provider


class InvalidParametersError(AnalysisError):
    """Raised when invalid parameters are provided."""

    def __init__(
        self,
        message: str,
        details: dict[str, Any] | None = None,
    ) -> None:
        """
        Initialize an InvalidParametersError.

        Args:
            message: Description of what's invalid
            details: Specific parameter validation errors
        """
        super().__init__(
            code="INVALID_PARAMETERS",
            message=message,
            details=details,
        )


class RateLimitError(AnalysisError):
    """Raised when rate limited by data provider."""

    def __init__(self, provider: str, retry_after: int | None = None) -> None:
        """
        Initialize a RateLimitError.

        Args:
            provider: Name of the provider that rate limited
            retry_after: Seconds until retry is allowed (if known)
        """
        details: dict[str, Any] = {"provider": provider}
        if retry_after is not None:
            details["retry_after_seconds"] = retry_after

        super().__init__(
            code="RATE_LIMITED",
            message=f"Rate limited by {provider}",
            details=details,
        )
        self.provider = provider
        self.retry_after = retry_after


class ConfigurationError(AnalysisError):
    """Raised when there's a configuration problem."""

    def __init__(self, message: str, missing_vars: list[str] | None = None) -> None:
        """
        Initialize a ConfigurationError.

        Args:
            message: Description of the configuration problem
            missing_vars: List of missing environment variables
        """
        details: dict[str, Any] = {}
        if missing_vars:
            details["missing_environment_variables"] = missing_vars

        super().__init__(
            code="CONFIGURATION_ERROR",
            message=message,
            details=details,
        )
