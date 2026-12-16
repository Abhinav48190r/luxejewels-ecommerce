import { Prisma } from "@prisma/client";
import env from "../config/env.ts";

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = [];

  // ============================================
  // LOG (never log sensitive data)
  // ============================================
  const logPayload = {
    method: req.method,
    url: req.originalUrl,
    statusCode,
    message,
    userId: req.user?.id || "anonymous",
    ip: req.ip,
    timestamp: new Date().toISOString(),
  };

  if (statusCode >= 500) {
    console.error("❌ Server Error:", logPayload);
    if (env.isDevelopment) console.error(err.stack);
  } else if (statusCode >= 400 && env.isDevelopment) {
    console.warn("⚠️  Client Error:", logPayload);
  }

  // ============================================
  // PRISMA ERRORS
  // ============================================
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      statusCode = 409;
      const field = err.meta?.target?.[0] || "field";
      message = `A record with this ${field} already exists`;
    } else if (err.code === "P2025") {
      statusCode = 404;
      message = "Record not found";
    } else if (err.code === "P2003") {
      statusCode = 400;
      message = "Related record not found";
    } else if (env.isProduction) {
      message = "Database operation failed";
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = env.isProduction ? "Invalid data provided" : err.message;
  }

  // ============================================
  // ZOD
  // ============================================
  if (err.name === "ZodError" || Array.isArray(err.errors)) {
    statusCode = 400;
    message = "Validation error";
    errors = (err.errors || []).map((e) => ({
      field: e.path ? e.path.join(".") : e.field || "unknown",
      message: e.message,
    }));
  }

  // ============================================
  // JWT
  // ============================================
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // ============================================
  // MULTER
  // ============================================
  if (err.name === "MulterError") {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") message = "File too large (max 5MB)";
    else if (err.code === "LIMIT_FILE_COUNT") message = "Too many files";
    else if (err.code === "LIMIT_UNEXPECTED_FILE")
      message = "Unexpected file field";
  }

  // ============================================
  // SAFE RESPONSE
  // ============================================
  const response = {
    success: false,
    message,
    ...(errors.length > 0 && { errors }),
  };

  if (env.isDevelopment && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

export default errorHandler;
