import app from "./app.js";
import env from "./config/env.ts";
import { logger } from "./lib/logger.ts";
import { disconnectDatabase } from "./repositories/systemRepository.ts";
import { getEngine } from "./pricing/masterStore.js";
import productService from "./services/productService.js";
import kitService from "./services/kitService.js";
import categoryService from "./services/categoryService.ts";
import collectionService from "./services/collectionService.ts";

const PORT = env.port;

const server = app.listen(PORT, "0.0.0.0", () => {
  logger.info({ port: PORT }, `API listening on port ${PORT} (${env.nodeEnv})`);
  warmUp();
  // price alerts also follow product edits, so check them on a timer too
  setInterval(() => {
    import("./services/priceAlertService.js").then((m) => m.default.checkAll()).catch((e) => logger.warn({ err: e }, "price alert check failed"));
  }, 30 * 60 * 1000).unref();
  // daily metal-rate fetch when the Master Panel says "Rate API" (checked every 10 min)
  setInterval(() => {
    import("./pricing/rateFeed.js").then((m) => m.maybeRunDaily()).catch((e) => logger.warn({ err: e }, "rate feed failed"));
  }, 10 * 60 * 1000).unref();
  // reminders for bags left untouched (hourly)
  setInterval(() => {
    import("./services/bagReminderService.js").then((m) => m.default.autoRun()).catch((e) => logger.warn({ err: e }, "bag reminders failed"));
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
    logger.info({ ms: Date.now() - t0 }, "caches warmed");
  } catch (e) {
    logger.warn({ err: e }, "cache warm-up skipped");
  }
  // a new release can change how prices are worked out: bring stored listing prices up to date once
  import("./pricing/reprice.js").then((m) => m.repriceAll()).catch((e) => logger.warn({ err: e }, "start-up re-price skipped"));
}

// Graceful shutdown
const shutdown = async (signal) => {
  logger.info({ signal }, "shutting down");

  server.close(async () => {
    await disconnectDatabase();
    logger.info("HTTP server closed, database disconnected");
    process.exit(0);
  });

  // Force exit after 10s
  setTimeout(() => {
    logger.error("forced shutdown after 10 s timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (err) => {
  logger.fatal({ err }, "unhandled promise rejection");
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "uncaught exception");
  shutdown("uncaughtException");
});
