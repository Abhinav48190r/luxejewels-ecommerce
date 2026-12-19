// Every environment variable the API reads, validated once at start-up (PRD FR-P06).
// Other modules import `env` from here instead of reading process.env directly.
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

// "" in a .env file means "not set"
const opt = z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().optional());
const int = (fallback: number) =>
  z.preprocess((v) => (v === undefined || v === "" ? undefined : Number(v)), z.number().int().positive().default(fallback));

// "15m", "7d", "3600" (seconds) — anything else falls back
const expiry = (fallback: string) =>
  opt.transform((v): string | number => {
    if (!v) return fallback;
    if (/^\d+$/.test(v)) return Number(v) > 0 ? Number(v) : fallback;
    if (/^\d+[smhdw]$/i.test(v)) return v;
    console.warn(`Invalid expiry value "${v}"; using "${fallback}".`);
    return fallback;
  });

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: int(5000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    JWT_EXPIRES_IN: expiry("15m"),
    JWT_REFRESH_SECRET: opt,
    JWT_REFRESH_EXPIRES_IN: opt,
    REFRESH_TOKEN_EXPIRES_IN: opt,

    CLIENT_URL: opt,
    CORS_ORIGIN: opt,
    RATE_LIMIT_MAX: opt,
    DEBUG_ERRORS: opt,
    ADMIN_ALERT_EMAIL: opt,

    CLOUDINARY_CLOUD_NAME: opt,
    CLOUDINARY_API_KEY: opt,
    CLOUDINARY_API_SECRET: opt,

    // Razorpay: any of these names works
    RAZORPAY_KEY_ID: opt,
    RAZORPAY_KEY: opt,
    PAYMENT_KEY: opt,
    RAZORPAY_KEY_SECRET: opt,
    RAZORPAY_SECRET: opt,
    PAYMENT_SECRET: opt,
    PAYMENT_CURRENCY: opt,
    // Razorpay Dashboard → Webhooks → secret; without it the webhook endpoint answers 503
    RAZORPAY_WEBHOOK_SECRET: opt,
    // orders a customer may start per 10 minutes, and per IP per hour (card-testing guard)
    ORDER_LIMIT_PER_USER: opt,
    ORDER_LIMIT_PER_IP: opt,
    // 32 random bytes as base64 (or 64 hex characters): encrypts PANs taken at checkout
    PAN_ENCRYPTION_KEY: opt,

    SMTP_HOST: opt,
    SMTP_PORT: int(587),
    SMTP_USER: opt,
    SMTP_PASS: opt,
    EMAIL_FROM: opt,

    TAWK_PROPERTY_ID: opt,
    TAWK_WIDGET_ID: opt,
    TAWK_WEBHOOK_SECRET: opt,
    TAWK_AI_API_KEY: opt,
    TAWK_OPENAPI_SCHEMA_URL: opt,
  })
  .superRefine((e, ctx) => {
    // A short or example JWT secret lets anyone forge logins.
    if (e.NODE_ENV === "production" && (e.JWT_SECRET.length < 48 || /change-this|your-super-secret/i.test(e.JWT_SECRET))) {
      ctx.addIssue({ code: "custom", path: ["JWT_SECRET"], message: "must be at least 48 random characters in production" });
    }
    if (e.PAN_ENCRYPTION_KEY !== undefined && e.PAN_ENCRYPTION_KEY !== "") {
      const k = e.PAN_ENCRYPTION_KEY.trim();
      const bytes = /^[0-9a-f]{64}$/i.test(k) ? Buffer.from(k, "hex") : Buffer.from(k, "base64");
      if (bytes.length !== 32) ctx.addIssue({ code: "custom", path: ["PAN_ENCRYPTION_KEY"], message: "must be 32 bytes: base64 (44 characters) or 64 hex characters" });
    }
    for (const k of ["ORDER_LIMIT_PER_USER", "ORDER_LIMIT_PER_IP"] as const) {
      if (e[k] !== undefined && !(Number.isInteger(Number(e[k])) && Number(e[k]) > 0)) {
        ctx.addIssue({ code: "custom", path: [k], message: "must be a whole number above 0" });
      }
    }
    if (e.RATE_LIMIT_MAX !== undefined && !(Number(e.RATE_LIMIT_MAX) > 0)) {
      ctx.addIssue({ code: "custom", path: ["RATE_LIMIT_MAX"], message: "must be a positive number" });
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:");
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join(".") || "(env)"}: ${issue.message}`);
  process.exit(1);
}
const e = parsed.data;

const list = (v: string | undefined, fallback: string): string[] =>
  (v || fallback).split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);

const razorpayKey = e.RAZORPAY_KEY_ID || e.RAZORPAY_KEY || e.PAYMENT_KEY || "";
const razorpaySecret = e.RAZORPAY_KEY_SECRET || e.RAZORPAY_SECRET || e.PAYMENT_SECRET || "";
const isProduction = e.NODE_ENV === "production";

const env = {
  nodeEnv: e.NODE_ENV,
  isDevelopment: !isProduction,
  isProduction,
  port: e.PORT,
  databaseUrl: e.DATABASE_URL,

  /** First CLIENT_URL entry: base for links in emails. */
  siteUrl: list(e.CLIENT_URL, "http://localhost:5173")[0] as string,
  clientUrls: list(e.CLIENT_URL, "http://localhost:5173"),
  /** Requests per window for the general limiter; undefined = built-in default. */
  rateLimitMax: e.RATE_LIMIT_MAX ? Number(e.RATE_LIMIT_MAX) : undefined,
  /** Stack traces in error responses: never in production. */
  debugErrors: !isProduction && e.DEBUG_ERRORS === "true",
  adminAlertEmail: e.ADMIN_ALERT_EMAIL || "",

  jwt: {
    secret: e.JWT_SECRET,
    expiresIn: e.JWT_EXPIRES_IN,
    refreshSecret: e.JWT_REFRESH_SECRET || e.JWT_SECRET,
    refreshExpiresIn: e.JWT_REFRESH_EXPIRES_IN || e.REFRESH_TOKEN_EXPIRES_IN || "30d",
  },

  cors: {
    origin: e.CORS_ORIGIN ? e.CORS_ORIGIN.split(",").map((s) => s.trim()) : ["http://localhost:5173"],
  },

  cloudinary: {
    cloudName: e.CLOUDINARY_CLOUD_NAME,
    apiKey: e.CLOUDINARY_API_KEY,
    apiSecret: e.CLOUDINARY_API_SECRET,
  },

  razorpay: { keyId: razorpayKey, keySecret: razorpaySecret },

  payment: {
    key: razorpayKey,
    secret: razorpaySecret,
    currency: e.PAYMENT_CURRENCY || "INR",
    isSimulated: !razorpayKey || !razorpaySecret,
    webhookSecret: e.RAZORPAY_WEBHOOK_SECRET || "",
  },

  panKey: e.PAN_ENCRYPTION_KEY ? e.PAN_ENCRYPTION_KEY.trim() : "",

  orderLimits: {
    perUser10Min: e.ORDER_LIMIT_PER_USER ? Number(e.ORDER_LIMIT_PER_USER) : isProduction ? 5 : 100,
    perIpHour: e.ORDER_LIMIT_PER_IP ? Number(e.ORDER_LIMIT_PER_IP) : isProduction ? 20 : 1000,
  },

  smtp: {
    host: e.SMTP_HOST,
    port: e.SMTP_PORT,
    user: e.SMTP_USER,
    pass: e.SMTP_PASS,
    from: e.EMAIL_FROM || "noreply@luxejewels.com",
  },

  tawk: {
    propertyId: e.TAWK_PROPERTY_ID || "",
    widgetId: e.TAWK_WIDGET_ID || "default",
    webhookSecret: e.TAWK_WEBHOOK_SECRET || "",
    aiApiKey: e.TAWK_AI_API_KEY || "",
    openApiSchemaUrl: e.TAWK_OPENAPI_SCHEMA_URL || "",
  },
};

export type Env = typeof env;
export default env;
