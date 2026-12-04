import dotenv from "dotenv";
dotenv.config();

const required = ["DATABASE_URL", "JWT_SECRET"];

const missing = required.filter((k) => !process.env[k]);

if (missing.length > 0) {
  console.error(`❌ Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}

// A short or example JWT secret lets anyone forge logins: refuse to run in production.
if (
  process.env.NODE_ENV === "production" &&
  (process.env.JWT_SECRET.length < 48 ||
    /change-this|your-super-secret/i.test(process.env.JWT_SECRET))
) {
  console.error("❌ JWT_SECRET must be at least 48 random characters in production");
  process.exit(1);
}

// ============================================
// NORMALIZE JWT EXPIRY
// ============================================
const normalizeExpiry = (raw, fallback = "7d") => {
  if (raw === undefined || raw === null) return fallback;

  const v = String(raw).trim();
  if (!v) return fallback;

  if (/^\d+$/.test(v)) {
    const n = parseInt(v, 10);
    return n > 0 ? n : fallback;
  }

  if (/^\d+[smhdw]$/i.test(v)) {
    return v;
  }

  console.warn(
    `⚠️  Invalid expiry value "${v}" — falling back to "${fallback}".`,
  );
  return fallback;
};

// ============================================
// RAZORPAY / PAYMENT KEYS
// ============================================
const razorpayKey =
  process.env.RAZORPAY_KEY_ID ||
  process.env.RAZORPAY_KEY ||
  process.env.PAYMENT_KEY ||
  "";

const razorpaySecret =
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.RAZORPAY_SECRET ||
  process.env.PAYMENT_SECRET ||
  "";

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isDevelopment: process.env.NODE_ENV !== "production",
  isProduction: process.env.NODE_ENV === "production",

  port: parseInt(process.env.PORT) || 5000,

  databaseUrl: process.env.DATABASE_URL,

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: normalizeExpiry(process.env.JWT_EXPIRES_IN, "7d"),
    refreshSecret: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    refreshExpiresIn: normalizeExpiry(
      process.env.JWT_REFRESH_EXPIRES_IN ||
        process.env.REFRESH_TOKEN_EXPIRES_IN,
      "30d",
    ),
  },

  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
      : ["http://localhost:5173"],
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  razorpay: {
    keyId: razorpayKey,
    keySecret: razorpaySecret,
  },

  payment: {
    key: razorpayKey,
    secret: razorpaySecret,
    currency: process.env.PAYMENT_CURRENCY || "INR",
    isSimulated: !razorpayKey || !razorpaySecret,
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.EMAIL_FROM || "noreply@luxejewels.com",
  },

  // ============================================
  // TAWK.TO CHATBOT
  // ============================================
  tawk: {
    propertyId: process.env.TAWK_PROPERTY_ID || "",
    widgetId: process.env.TAWK_WIDGET_ID || "default",
    webhookSecret: process.env.TAWK_WEBHOOK_SECRET || "",
    aiApiKey: process.env.TAWK_AI_API_KEY || "",
    openApiSchemaUrl: process.env.TAWK_OPENAPI_SCHEMA_URL || "",
  },
};

export default env;