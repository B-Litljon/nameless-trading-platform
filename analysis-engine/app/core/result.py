"""
Result pattern for type-safe error handling.

This module provides a Rust-like Result type for explicit error handling
without exceptions. All functions that can fail should return Result[T, E].
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Generic, TypeVar, Union, cast, overload

T = TypeVar("T")
E = TypeVar("E")
U = TypeVar("U")
F = TypeVar("F")


@dataclass(frozen=True, slots=True)
class Ok(Generic[T]):
    """Success result containing a value."""

    value: T

    def is_ok(self) -> bool:
        """Return True if this is an Ok result."""
        return True

    def is_err(self) -> bool:
        """Return False since this is an Ok result."""
        return False

    def unwrap(self) -> T:
        """Extract the success value."""
        return self.value

    def unwrap_or(self, default: T) -> T:
        """Return the success value (ignoring default)."""
        return self.value

    def unwrap_or_else(self, fn: Callable[[], T]) -> T:
        """Return the success value (ignoring fn)."""
        return self.value

    def map(self, fn: Callable[[T], U]) -> Ok[U]:
        """Apply fn to the contained value."""
        return Ok(fn(self.value))

    def map_err(self, fn: Callable[[E], F]) -> Ok[T]:
        """Return self unchanged since there's no error."""
        return self

    def and_then(self, fn: Callable[[T], Result[U, E]]) -> Result[U, E]:
        """Chain operations that may fail."""
        return fn(self.value)

    def or_else(self, fn: Callable[[E], Result[T, F]]) -> Ok[T]:
        """Return self since there's no error."""
        return self


@dataclass(frozen=True, slots=True)
class Err(Generic[E]):
    """Error result containing an error value."""

    error: E

    def is_ok(self) -> bool:
        """Return False since this is an Err result."""
        return False

    def is_err(self) -> bool:
        """Return True if this is an Err result."""
        return True

    def unwrap(self) -> None:
        """Raise an error since there's no success value."""
        raise ValueError(f"Called unwrap on Err: {self.error}")

    def unwrap_or(self, default: T) -> T:
        """Return the default value since this is an error."""
        return default

    def unwrap_or_else(self, fn: Callable[[], T]) -> T:
        """Call fn to get a default value."""
        return fn()

    def map(self, fn: Callable[[T], U]) -> Err[E]:
        """Return self unchanged since there's no value to map."""
        return self

    def map_err(self, fn: Callable[[E], F]) -> Err[F]:
        """Apply fn to the contained error."""
        return Err(fn(self.error))

    def and_then(self, fn: Callable[[T], Result[U, E]]) -> Err[E]:
        """Return self since there's no value to chain."""
        return self

    def or_else(self, fn: Callable[[E], Result[T, F]]) -> Result[T, F]:
        """Try to recover from the error."""
        return fn(self.error)


# Type alias for Result
Result = Union[Ok[T], Err[E]]


def ok(value: T) -> Ok[T]:
    """Create a success result."""
    return Ok(value)


def err(error: E) -> Err[E]:
    """Create an error result."""
    return Err(error)


def is_ok(result: Result[T, E]) -> bool:
    """Check if result is Ok."""
    return result.is_ok()


def is_err(result: Result[T, E]) -> bool:
    """Check if result is Err."""
    return result.is_err()
