
import env from "../config/env.ts";
import { logger } from "../lib/logger.ts";
import { isAppError } from "../lib/errors.ts";

export const notFound = (req, res, _next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Services throw plain `new Error("...")`; infer a proper HTTP status
// from the message so client mistakes don't surface as 500s.
const MESSAGE_STATUS_RULES = [
  [/^CORS not allowed/i, 403],
  [/not found/i, 404],
  [/password is incorrect/i, 400], // logged-in user, wrong form input: don't trigger client logout
  [/invalid email or password/i, 401],
  [/deactivated/i, 403],
  [/account locked/i, 429],
  [/already (exists|in wishlist|reviewed|paid)/i, 409],
  [
    /coupon|cart is empty|insufficient stock|cannot be cancelled|is required|are required|must be|minimum|invalid|not available|unavailable|not paid|not yet active|expired|usage limit/i,
    400,
  ],
];

const inferStatusFromMessage = (message = "") => {
  for (const [pattern, status] of MESSAGE_STATUS_RULES) {
    if (pattern.test(message)) return status;
  }
  return 500;
};

// Stack traces only when explicitly asked for (DEBUG_ERRORS=true) and never in production.
const showDebug =
  env.debugErrors;

export const errorHandler = (err, req, res, _next) => {
  // Expected failures (AppError) carry their own status and code
  if (isAppError(err)) {
    (req.log || logger).debug({ code: err.code, status: err.statusCode }, err.message);
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.statusCode >= 500 && !showDebug ? "Internal server error" : err.message,
      ...(err.details && { errors: err.details }),
      ...(showDebug && { stack: err.stack }),
    });
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";

  const isPrismaError = err.name?.startsWith("PrismaClient");

  if (isPrismaError && !err.code) {
    // e.g. PrismaClientValidationError from a malformed query param
    statusCode = err.name === "PrismaClientValidationError" ? 400 : 500;
    message = statusCode === 400 ? "Invalid request" : "Internal server error";
  } else if (!isPrismaError && statusCode === 500 && !err.code) {
    statusCode = inferStatusFromMessage(message);
  }

  // upload problems (too big, too many files) are the sender's mistake
  if (err.name === "MulterError") {
    statusCode = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Each photo must be under 5 MB" : err.code === "LIMIT_UNEXPECTED_FILE" ? "Too many files" : "Upload failed";
  }

  // body-parser JSON syntax errors
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body";
  }

  // Prisma errors
  if (err.code === "P2002") {
    statusCode = 409;
    const field = err.meta?.target?.[0] || "field";
    message = `A record with this ${field} already exists`;
  }

  if (err.code === "P2025") {
    statusCode = 404;
    message = "Record not found";
  }

  if (err.code === "P2003") {
    statusCode = 400;
    message = "Related record not found";
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // Mongoose-style validation (if any)
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  // Any other Prisma error with a code we don't map: don't leak internals
  if (isPrismaError && err.code && !["P2002", "P2025", "P2003"].includes(err.code)) {
    statusCode = 500;
    message = "Internal server error";
  }

  // Unexpected failures are logged with the stack; client mistakes stay quiet
  if (statusCode >= 500) (req.log || logger).error({ err }, `Unhandled error: ${err.message}`);
  else (req.log || logger).debug({ status: statusCode }, message);

  if (statusCode >= 500 && !showDebug) {
    message = "Internal server error";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(showDebug && { stack: err.stack }),
  });
};
