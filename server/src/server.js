import app from "./app.js";
import env from "./config/env.js";
import prisma from "./config/database.js";
import { getEngine } from "./pricing/masterStore.js";
import productService from "./services/productService.js";
import kitService from "./services/kitService.js";
import categoryService from "./services/categoryService.js";
import collectionService from "./services/collectionService.js";

const PORT = process.env.PORT || env.port || 5000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT} (${env.nodeEnv})`);
  warmUp();
  // price alerts also follow product edits, so check them on a timer too
  setInterval(() => {
    import("./services/priceAlertService.js").then((m) => m.default.checkAll()).catch((e) => console.warn("price alerts:", e.message));
  }, 30 * 60 * 1000).unref();
  // daily metal-rate fetch when the Master Panel says "Rate API" (checked every 10 min)
  setInterval(() => {
    import("./pricing/rateFeed.js").then((m) => m.maybeRunDaily()).catch((e) => console.warn("rate feed:", e.message));
  }, 10 * 60 * 1000).unref();
  // reminders for bags left untouched (hourly)
  setInterval(() => {
    import("./services/bagReminderService.js").then((m) => m.default.autoRun()).catch((e) => console.warn("bag reminders:", e.message));
  }, 60 * 60 * 1000).unref();
});

// Fill the pricing engine and home-page caches so the first visitor doesn't wait
// for a dozen cold database round-trips.
async function warmUp() {
  const t0 = Date.now();
  try {
    await getEngine();
    await Promise.all([
      productService.getFeaturedProducts(),
      productService.getNewArrivals(),
      productService.getBestSellers(),
      productService.getFacets(),
      kitService.getFeaturedKits?.(),
      categoryService.getAllCategories(),
      collectionService.getAllCollections(),
    ]);
    console.log(`🔥 Caches warmed in ${Date.now() - t0} ms`);
  } catch (e) {
    console.warn("Cache warm-up skipped:", e.message);
  }
}

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`\n${signal} received — shutting down gracefully`);

  server.close(async () => {
    await prisma.$disconnect();
    console.log("✅ HTTP server closed, DB disconnected");
    process.exit(0);
  });

  // Force exit after 10s
  setTimeout(() => {
    console.error("⚠️  Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
  shutdown("unhandledRejection");
});
