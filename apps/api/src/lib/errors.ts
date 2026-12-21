// One error type for expected failures. Services throw these; the error middleware turns
// them into { success: false, code, message } with the right HTTP status.
//
// Older code throws `new Error(msg)` with a `statusCode` property; the middleware still
// understands that, so modules can move to AppError one at a time.

export type ErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "UNAVAILABLE"
  | "INTERNAL"
  // checkout reasons the storefront can act on
  | "OUT_OF_STOCK"
  | "STOCK_CHANGED"
  | "COUPON_INVALID"
  | "COUPON_NOT_STARTED"
  | "COUPON_EXPIRED"
  | "COUPON_USED_UP"
  | "COUPON_PER_USER"
  | "COUPON_MIN_ORDER"
  | "PAN_REQUIRED";

const DEFAULT_CODE: Record<number, ErrorCode> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "VALIDATION",
  429: "RATE_LIMITED",
  503: "UNAVAILABLE",
};

export interface AppErrorOptions {
  code?: ErrorCode;
  /** Field-level problems, e.g. [{ field: "phone", message: "Enter a 10-digit mobile number" }] */
  details?: Array<{ field: string; message: string }>;
  cause?: unknown;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details: AppErrorOptions["details"];
  /** Expected errors (4xx) are not bugs and are logged quietly. */
  readonly expected: boolean;

  constructor(statusCode: number, message: string, options: AppErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = options.code ?? DEFAULT_CODE[statusCode] ?? (statusCode >= 500 ? "INTERNAL" : "BAD_REQUEST");
    this.details = options.details;
    this.expected = statusCode < 500;
  }
}

export const badRequest = (message: string, options?: AppErrorOptions) => new AppError(400, message, options);
export const unauthorized = (message = "Please sign in", options?: AppErrorOptions) => new AppError(401, message, options);
export const forbidden = (message = "You do not have access to this", options?: AppErrorOptions) => new AppError(403, message, options);
export const notFound = (message = "Not found", options?: AppErrorOptions) => new AppError(404, message, options);
export const conflict = (message: string, options?: AppErrorOptions) => new AppError(409, message, options);
export const tooManyRequests = (message = "Too many requests, please try again later", options?: AppErrorOptions) =>
  new AppError(429, message, options);
export const unavailable = (message = "Service temporarily unavailable", options?: AppErrorOptions) =>
  new AppError(503, message, options);

export const isAppError = (err: unknown): err is AppError => err instanceof AppError;
