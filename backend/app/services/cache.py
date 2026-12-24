"""Simple thread-safe TTL cache to reduce GitHub API rate-limit usage."""

from collections.abc import Callable
from threading import Lock
from time import monotonic
from typing import Any, TypeVar

T = TypeVar("T")


class TTLCache:
    """Bounded in-memory cache with per-entry expiration."""

    def __init__(self, ttl_seconds: int = 300, max_items: int = 512) -> None:
        self._ttl_seconds = ttl_seconds
        self._max_items = max_items
        self._store: dict[str, tuple[float, Any]] = {}
        self._lock = Lock()

    def get(self, key: str) -> tuple[bool, Any]:
        """Return ``(hit, value)`` if key is present and unexpired."""
        if self._ttl_seconds <= 0:
            return False, None
        now = monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return False, None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                return False, None
            return True, value

    def set(self, key: str, value: Any) -> None:
        """Store a value with TTL expiration and simple oldest-entry eviction."""
        if self._ttl_seconds <= 0:
            return
        expires_at = monotonic() + self._ttl_seconds
        with self._lock:
            if len(self._store) >= self._max_items and key not in self._store:
                oldest_key = min(self._store, key=lambda k: self._store[k][0])
                del self._store[oldest_key]
            self._store[key] = (expires_at, value)

    def clear(self) -> None:
        """Remove all cached entries."""
        with self._lock:
            self._store.clear()

    def get_or_set(self, key: str, loader: Callable[[], T]) -> tuple[T, bool]:
        """Return ``(value, cached)`` using ``loader`` on cache miss."""
        hit, value = self.get(key)
        if hit:
            return value, True
        loaded = loader()
        self.set(key, loaded)
        return loaded, False
