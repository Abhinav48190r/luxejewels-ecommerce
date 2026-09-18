// ============================================
// SIMPLE IN-MEMORY CACHE
// Extensible to Redis by swapping the implementation
// ============================================

class MemoryCache {
  constructor() {
    this.store = new Map();
    this.timers = new Map();
  }

  set(key, value, ttlSeconds = 60) {
    // Clear existing timer
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });

    // Auto-cleanup after TTL
    const timer = setTimeout(() => {
      this.store.delete(key);
      this.timers.delete(key);
    }, ttlSeconds * 1000);

    // Don't keep process alive just for cache cleanup
    if (timer.unref) timer.unref();
    this.timers.set(key, timer);
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.timers.delete(key);
      return null;
    }

    return entry.value;
  }

  delete(key) {
    if (this.timers.has(key)) {
      clearTimeout(this.timers.get(key));
      this.timers.delete(key);
    }
    this.store.delete(key);
  }

  // Invalidate all keys matching a prefix (e.g., "products:")
  invalidatePrefix(prefix) {
    let count = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.delete(key);
        count++;
      }
    }
    return count;
  }

  clear() {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.store.clear();
    this.timers.clear();
  }

  size() {
    return this.store.size;
  }
}

export const cache = new MemoryCache();

// ============================================
// CACHE KEY HELPERS
// ============================================
export const cacheKeys = {
  featuredProducts: "products:featured",
  newArrivals: "products:new-arrivals",
  bestSellers: "products:best-sellers",
  categories: "categories:active",
  collections: "collections:active",
  productsList: (query) => `products:list:${JSON.stringify(query)}`,
  productBySlug: (slug) => `products:slug:${slug}`,
};

// ============================================
// INVALIDATION HELPERS
// ============================================
export const invalidateProductCache = () => {
  cache.invalidatePrefix("products:");
};

export const invalidateCategoryCache = () => {
  cache.invalidatePrefix("categories:");
};

export const invalidateCollectionCache = () => {
  cache.invalidatePrefix("collections:");
};

export default cache;
