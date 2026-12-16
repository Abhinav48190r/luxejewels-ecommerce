// Structured logging (pino). JSON lines in production, readable single lines in development.
// Secrets and personal data are masked before anything is written (PRD NFR-19, DPDP).
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { pino, type LoggerOptions } from "pino";
import { pinoHttp } from "pino-http";
import env from "../config/env.ts";

const MASK = "[redacted]";

/** Keys whose values never reach the log, wherever they appear in a logged object. */
const SENSITIVE_KEYS = [
  "password", "currentPassword", "newPassword", "confirmPassword",
  "token", "accessToken", "refreshToken", "otp", "secret",
  "pan", "panNumber", "phone", "mobile", "email", "cardNumber", "cvv",
];

const redactPaths = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-ai-api-key"]',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  ...SENSITIVE_KEYS.flatMap((k) => [k, `*.${k}`, `*.*.${k}`]),
];

/** Query-string values that carry secrets (stop links, reset codes) are masked in logged URLs. */
const SECRET_QUERY = /([?&](?:token|code|otp|key|signature)=)[^&#]*/gi;
export const maskUrl = (url = ""): string => url.replace(SECRET_QUERY, `$1${MASK}`);

const options: LoggerOptions = {
  level: env.isProduction ? "info" : "debug",
  base: { service: "luxe-api", env: env.nodeEnv },
  redact: { paths: redactPaths, censor: MASK },
  timestamp: pino.stdTimeFunctions.isoTime,
};

const devTransport = {
  target: "pino-pretty",
  options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname,service,env", singleLine: true },
};

export const logger = env.isProduction ? pino(options) : pino({ ...options, transport: devTransport });

/** Request logging: one line per request with a request id (also sent back as X-Request-Id). */
export const httpLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage, res: ServerResponse) => {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  autoLogging: { ignore: (req) => req.url === "/health" || req.url === "/ready" },
  customLogLevel: (_req, res, err) => (err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info"),
  customSuccessMessage: (req, res, ms) => `${req.method} ${maskUrl(req.url)} ${res.statusCode} ${Math.round(ms)}ms`,
  customErrorMessage: (req, res) => `${req.method} ${maskUrl(req.url)} ${res.statusCode}`,
  serializers: {
    req: (req) => ({ id: req.id, method: req.method, url: maskUrl(req.url), ip: req.remoteAddress }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
  // keep request lines short in development; full objects in production
  ...(env.isProduction ? {} : { quietReqLogger: true, quietResLogger: true }),
});

export default logger;
