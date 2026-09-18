// ============================================
// CACHE INVALIDATION MIDDLEWARE
// Wraps res.json and invalidates cache after
// successful mutations.
// ============================================

import {
  invalidateProductCache,
  invalidateCategoryCache,
  invalidateCollectionCache,
} from "../utils/cache.js";

// Invalidate product cache after any product mutation
export const invalidateProductsAfter = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    if (res.statusCode < 400) {
      invalidateProductCache();
    }
    return originalJson(body);
  };

  next();
};

// Invalidate category + product cache after category mutation
export const invalidateCategoriesAfter = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    if (res.statusCode < 400) {
      invalidateCategoryCache();
      invalidateProductCache();
    }
    return originalJson(body);
  };

  next();
};

// Invalidate collection + product cache after collection mutation
export const invalidateCollectionsAfter = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    if (res.statusCode < 400) {
      invalidateCollectionCache();
      invalidateProductCache();
    }
    return originalJson(body);
  };

  next();
};

export default {
  invalidateProductsAfter,
  invalidateCategoriesAfter,
  invalidateCollectionsAfter,
};
