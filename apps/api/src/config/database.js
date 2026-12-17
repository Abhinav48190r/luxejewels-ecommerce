// server/src/config/database.js
import { PrismaClient } from "@prisma/client";
import { numberFields } from "./numberFields.ts";

// ============================================
// PRISMA CLIENT — with auto-retry on connection drop
// ============================================
// DATABASE_URL should include:
//   ?connection_limit=10&pool_timeout=30&connect_timeout=60  (DB allows 100; a page fires ~6 calls at once)
//   &socket_timeout=60&keepalive=true

const base = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  errorFormat: "minimal",
});

// ============================================
// CONNECTION ERROR COUNTER
// ============================================
// Track repeated failures so we can force a reconnect if needed
let connectionErrors = 0;
let lastErrorTime = 0;

const TRANSIENT_ERRORS = [
  "ConnectionReset",
  "Connection refused",
  "forcibly closed",
  "Timed out fetching a new connection",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
];

const isTransient = (message = "") =>
  TRANSIENT_ERRORS.some((e) => message.includes(e));

// ============================================
// ERROR HANDLER — auto-reconnect on drop
// ============================================
base.$on("error", async (e) => {
  const msg = e.message || "";
  const now = Date.now();

  // Rate-limit logging so terminal doesn't spam
  if (now - lastErrorTime > 3000) {
    console.error(`[Prisma Error] ${msg}`);
    lastErrorTime = now;
  }

  if (!isTransient(msg)) return;

  connectionErrors++;

  // After 3 consecutive drops, force a full reconnect
  if (connectionErrors >= 3) {
    console.warn("[Prisma] Too many transient errors — reconnecting...");
    try {
      await base.$disconnect();
      await base.$connect();
      console.log("[Prisma] ✅ Reconnected successfully");
      connectionErrors = 0;
    } catch (reconnectErr) {
      console.error("[Prisma] Reconnect failed:", reconnectErr.message);
    }
  }
});

// Reset counter on successful queries (via middleware)
base.$use(async (params, next) => {
  try {
    const result = await next(params);
    // Success — reset error counter
    if (connectionErrors > 0) connectionErrors = 0;
    return result;
  } catch (error) {
    const msg = error?.message || "";
    if (isTransient(msg)) {
      console.warn(
        `[Prisma Middleware] Transient error on ${params.model}.${params.action} — retrying once`,
      );
      // Retry once after a short delay
      await new Promise((r) => setTimeout(r, 300));
      return await next(params);
    }
    throw error;
  }
});

// Some Decimal columns are read back as plain numbers: see numberFields.ts.
const prisma = base.$extends(numberFields);

// ============================================
// UNHANDLED REJECTION
// ============================================
process.on("unhandledRejection", (reason) => {
  if (
    reason &&
    typeof reason === "object" &&
    reason.message &&
    reason.message.includes("Prisma")
  ) {
    console.error("[Prisma Unhandled]", reason.message);
  }
});

// ============================================
// CONNECTION TEST
// ============================================
export const testDatabaseConnection = async () => {
  try {
    await prisma.$connect();
    console.log("✅ Database connected");

    const userCount = await prisma.user.count();
    const productCount = await prisma.product.count();
    console.log(`📊 Users: ${userCount} · Products: ${productCount}`);

    return true;
  } catch (error) {
    console.error("❌ DB connection failed:", error.message);
    return false;
  }
};

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
const shutdown = async () => {
  try {
    await prisma.$disconnect();
    console.log("🔌 Prisma disconnected");
  } catch (e) {
    console.error("Disconnect error:", e.message);
  }
};

process.on("SIGINT", async () => {
  await shutdown();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await shutdown();
  process.exit(0);
});

export default prisma;
