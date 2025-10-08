from typing import Any, Optional
from datetime import datetime, timedelta
from functools import wraps

class MemoryCache:
    def __init__(self):
        self._cache = {}
        self._expiry = {}
    
    async def init(self):
        """Initialize cache"""
        print("✅ Cache initialized successfully")
        return True
    
    async def get(self, key: str) -> Optional[Any]:
        """Get value from cache"""
        if key in self._expiry and self._expiry[key] < datetime.now():
            del self._cache[key]
            del self._expiry[key]
            return None
        return self._cache.get(key)
    
    async def set(self, key: str, value: Any, expire: int = 300):
        """Set value in cache with expiration"""
        self._cache[key] = value
        if expire > 0:
            self._expiry[key] = datetime.now() + timedelta(seconds=expire)
    
    async def delete(self, key: str):
        """Delete key from cache"""
        if key in self._cache:
            del self._cache[key]
        if key in self._expiry:
            del self._expiry[key]
    
    async def delete_pattern(self, pattern: str):
        """Delete keys matching pattern"""
        keys_to_delete = [key for key in self._cache.keys() if pattern in key]
        for key in keys_to_delete:
            await self.delete(key)
    
    async def clear(self):
        """Clear all cache"""
        self._cache.clear()
        self._expiry.clear()

# Create cache instance
cache_instance = MemoryCache()

# Cache decorator function
def cache(expire: int = 300):
    """Cache decorator for async functions"""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Create cache key from function name and arguments
            key_parts = [func.__module__, func.__name__]
            for arg in args:
                key_parts.append(str(arg))
            for k, v in sorted(kwargs.items()):
                if k not in ['db', 'request']:  # Skip common parameters that can't be serialized
                    key_parts.append(f"{k}:{v}")
            key = ":".join(key_parts)
            
            # Try to get from cache
            cached_result = await cache_instance.get(key)
            if cached_result is not None:
                return cached_result
            
            # Execute function and cache result
            result = await func(*args, **kwargs)
            await cache_instance.set(key, result, expire)
            
            return result
        return wrapper
    return decorator

# Export the cache instance and decorator
cache = cache_instance
cache_decorator = cache