import app from "./app.js";
import env from "./config/env.js";
import prisma from "./config/database.js";

const PORT = process.env.PORT || env.port || 5000;

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT} (${env.nodeEnv})`);
});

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
