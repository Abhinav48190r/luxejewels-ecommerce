import rateLimit from "express-rate-limit";
import env from "../config/env.js";

const isDev = env.isDevelopment;

// ============================================
// 1. GLOBAL API
// ============================================
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 10000 : 500,
  message: {
    success: false,
    message: "Too many requests. Please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === "/health",
});

// ============================================
// 2. AUTH (login/register)
// ============================================
// Counts only failed attempts, per IP, across all emails (stops credential
// stuffing; the per-account lockout in authService stops guessing one account).
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 50 : 10,
  message: {
    success: false,
    message: "Too many sign-in attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
});

// ============================================
// 3. STRICT (orders, uploads)
// ============================================
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 200 : 30,
  message: {
    success: false,
    message: "Too many requests on this action. Please wait.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// 4. SEARCH (products listing)
// ============================================
export const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isDev ? 1000 : 60,
  message: {
    success: false,
    message: "Too many search requests. Please wait a moment.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// 5. PAYMENT
// ============================================
export const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: isDev ? 100 : 10,
  message: {
    success: false,
    message: "Too many payment attempts. Please wait.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// FORGOT PASSWORD (emails a code): every request counts
// ============================================
export const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 20 : 5,
  message: { success: false, message: "Too many code requests. Please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});
