import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";

import env from "./config/env.js";
import { cache } from "./utils/cache.js";
import openApiSchema from "./config/openApiSchema.js";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import kitRoutes from "./routes/kitRoutes.js";
import pricingRoutes from "./routes/pricingRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import { activityLogger } from "./middleware/activityLog.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import masterRoutes from "./routes/masterRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import aiToolRoutes from "./routes/aiToolRoutes.js";
import tawkWebhookRoutes from "./routes/tawkWebhookRoutes.js";
import adminChatRoutes from "./routes/adminChatRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const allowedOrigins = env.cors.origin;

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      console.warn(`🚫 CORS blocked: ${origin}`);
      return callback(new Error(`CORS not allowed: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-AI-Api-Key"],
  }),
);

app.use(compression());

app.use(
  express.json({
    limit: "10mb",
    verify: (req, res, buf) => {
      if (req.originalUrl.startsWith("/api/webhooks/tawk")) {
        req.rawBody = buf;
      }
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

if (env.isDevelopment) {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProduction ? 300 : 1000,
  message: {
    success: false,
    message: "Too many requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path === "/health" ||
    req.path === "/api/debug-echo" || // 🆕 skip debug endpoint
    req.path.startsWith("/api/webhooks/tawk"),
});

app.use("/api", limiter);
app.use("/api", activityLogger); // admin changes → activity log

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    ...(env.isDevelopment && {
      cache: { entries: cache.size() },
    }),
  });
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LuxeJewels API",
    version: "1.0.0",
    docs: "/api",
  });
});

app.get("/openapi/tawk.yaml", (req, res) => {
  res.type("text/yaml");
  res.send(openApiSchema);
});

// ============================================
// 🆕 DEBUG ENDPOINT — DELETE AFTER FIXING
// ============================================
app.post("/api/debug-echo", (req, res) => {
  console.log("[DEBUG-ECHO] body:", req.body);
  console.log("[DEBUG-ECHO] content-type:", req.headers["content-type"]);
  console.log("[DEBUG-ECHO] content-length:", req.headers["content-length"]);
  res.json({
    success: true,
    receivedBody: req.body,
    bodyType: typeof req.body,
    contentType: req.headers["content-type"],
    contentLength: req.headers["content-length"],
  });
});
// ============================================

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/kits", kitRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/banners", bannerRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/master", masterRoutes);
app.use("/api/payments", paymentRoutes);

app.use("/api/ai/tools", aiToolRoutes);
app.use("/api/webhooks/tawk", tawkWebhookRoutes);
app.use("/api/admin/chat", adminChatRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
