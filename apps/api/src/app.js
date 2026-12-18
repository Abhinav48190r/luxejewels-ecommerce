import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";

import env from "./config/env.ts";
import { httpLogger } from "./lib/logger.ts";
import openApiSchema from "./config/openApiSchema.js";
import healthRoutes from "./routes/healthRoutes.ts";
import { buildOpenApi } from "./docs/openapi.ts";
import { requireAuth, requireAdmin } from "./middleware/authMiddleware.js";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import kitRoutes from "./routes/kitRoutes.js";
import pricingRoutes from "./routes/pricingRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import collectionRoutes from "./routes/collectionRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import priceAlertRoutes from "./routes/priceAlertRoutes.js";
import newsletterRoutes from "./routes/newsletterRoutes.ts";
import { pagesRouter, contactRouter } from "./routes/contentRoutes.ts";
import razorpayWebhookRoutes from "./routes/razorpayWebhookRoutes.ts";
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
import sanitizeInput from "./middleware/sanitize.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import { seoRepository } from "./repositories/seoRepository.ts";
import { CONTENT_SLUGS } from "@luxe/shared/content";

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
    allowedHeaders: ["Content-Type", "Authorization", "X-AI-Api-Key", "X-CSRF"],
  }),
);

app.use(compression());

app.use(
  express.json({
    limit: "10mb",
    verify: (req, res, buf) => {
      // webhooks are signed over the exact bytes received
      if (req.originalUrl.startsWith("/api/webhooks/tawk") || req.originalUrl.startsWith("/api/webhooks/razorpay")) {
        req.rawBody = buf;
      }
    },
  }),
);
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
// Strip script tags / inline handlers / javascript: URLs from user text
app.use(sanitizeInput);

app.use(httpLogger); // one structured line per request, X-Request-Id on every response

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // RATE_LIMIT_MAX lets automated test runs (many requests from one IP) raise it; login limits stay
  max: env.rateLimitMax || (env.isProduction ? 300 : 1000),
  message: {
    success: false,
    message: "Too many requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) =>
    req.path === "/health" ||
    req.path.startsWith("/api/webhooks/tawk") ||
    req.path.startsWith("/api/webhooks/razorpay"),
});

app.use("/api", limiter);
app.use("/api", activityLogger); // admin changes → activity log

app.use(healthRoutes); // GET /health and GET /ready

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
// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/kits", kitRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/price-alerts", priceAlertRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/pages", pagesRouter);
app.use("/api/webhooks/razorpay", razorpayWebhookRoutes);
app.use("/api/contact", contactRouter);
// sitemap for search engines (the storefront serves it at /sitemap.xml)
app.get("/api/seo/sitemap.xml", async (req, res, next) => {
  try {
    const site = env.siteUrl;
    const { products, kits, categories, collections } = await seoRepository.sitemapEntries();
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const url = (p, d, pr) => `<url><loc>${esc(site + p)}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ""}<priority>${pr}</priority></url>`;
    const urls = [
      url("/", null, "1.0"), url("/products", null, "0.9"), url("/kits", null, "0.8"), url("/collections", null, "0.7"),
      ...[...CONTENT_SLUGS, "shipping", "privacy", "terms", "grievance"].map((p) => url(`/${p}`, null, "0.3")),
      ...categories.map((c) => url(`/products?category=${encodeURIComponent(c.slug)}`, c.updatedAt, "0.7")),
      ...collections.map((c) => url(`/collections/${encodeURIComponent(c.slug)}`, c.updatedAt, "0.6")),
      ...products.map((p) => url(`/products/${encodeURIComponent(p.slug)}`, p.updatedAt, "0.8")),
      ...kits.map((k) => url(`/kits/${encodeURIComponent(k.slug)}`, k.updatedAt, "0.8")),
    ];
    res.type("application/xml").set("Cache-Control", "public, max-age=3600")
      .send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
  } catch (e) { next(e); }
});

// "stop bag reminders" link from the email (no sign-in)
app.post("/api/bag-reminders/stop", async (req, res, next) => {
  try {
    const { default: svc } = await import("./services/bagReminderService.js");
    await svc.stop(String(req.body?.u || ""), req.body?.t);
    res.json({ success: true, message: "Bag reminders turned off" });
  } catch (e) { next(e); }
});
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

// OpenAPI document generated from the routes above (open in development, admins only in production)
let openApiDoc = null;
app.get(
  "/api/docs/openapi.json",
  ...(env.isProduction ? [requireAuth, requireAdmin] : []),
  (req, res) => {
    openApiDoc ??= buildOpenApi(app);
    res.json(openApiDoc);
  },
);

app.use(notFound);
app.use(errorHandler);

export default app;
