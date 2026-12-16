import jwt from "jsonwebtoken";
import prisma from "../config/database.js";
import env from "../config/env.js";
import { parseCookies, ACCESS_COOKIE, issuedBefore } from "../utils/session.js";

// Token from "Authorization: Bearer …" (API scripts) or the httpOnly access cookie (browsers).
// Cookie-authenticated changes must carry X-CSRF: 1 — a custom header other sites can't send
// without passing our CORS check, so a forged form or link can't act as the user.
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
export function readToken(req) {
  const h = req.headers.authorization;
  if (h && h.startsWith("Bearer ")) return { token: h.slice(7), viaCookie: false };
  const c = parseCookies(req.headers.cookie)[ACCESS_COOKIE];
  return c ? { token: c, viaCookie: true } : { token: null, viaCookie: false };
}

export const requireAuth = async (req, res, next) => {
  try {
    const { token, viaCookie } = readToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }
    if (viaCookie && !SAFE.has(req.method) && req.headers["x-csrf"] !== "1") {
      return res.status(403).json({ success: false, message: "Missing CSRF header" });
    }

    // Verify token
    const decoded = jwt.verify(token, env.jwt.secret);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        passwordChangedAt: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Revoked: password or email changed after this token was issued
    if (issuedBefore(decoded, user.passwordChangedAt)) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please sign in again.",
      });
    }
    delete user.passwordChangedAt;

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated",
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired",
      });
    }

    next(error);
  }
};

export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin only.",
    });
  }
  next();
};

export const optionalAuth = async (req, res, next) => {
  try {
    const { token, viaCookie } = readToken(req);

    if (!token || (viaCookie && !SAFE.has(req.method) && req.headers["x-csrf"] !== "1")) {
      return next();
    }
    const decoded = jwt.verify(token, env.jwt.secret);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        passwordChangedAt: true,
      },
    });

    const revoked = !!user && issuedBefore(decoded, user.passwordChangedAt);
    if (user && user.isActive && !revoked) {
      delete user.passwordChangedAt;
      req.user = user;
    }

    next();
  } catch (error) {
    // Just continue without user for optional auth
    next();
  }
};
