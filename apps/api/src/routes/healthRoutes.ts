// GET /health  — the process is up (cheap; used by uptime checks).
// GET /ready   — the API can serve traffic: database reachable and pricing master loaded.
//                Returns 503 otherwise, so a load balancer or deploy can wait for it.
import { Router, type Request, type Response } from "express";
import env from "../config/env.ts";
import { cache } from "../utils/cache.js";
import { getEngine } from "../pricing/masterStore.js";
import { pingDatabase } from "../repositories/systemRepository.ts";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "OK",
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
    ...(env.isDevelopment && { cache: { entries: cache.size() } }),
  });
});

router.get("/ready", async (_req: Request, res: Response) => {
  const checks: Record<string, { ok: boolean; ms?: number; error?: string }> = {};

  try {
    checks.database = { ok: true, ms: await pingDatabase() };
  } catch (err) {
    checks.database = { ok: false, error: err instanceof Error ? err.message : "unreachable" };
  }

  try {
    const started = Date.now();
    await getEngine();
    checks.pricing = { ok: true, ms: Date.now() - started };
  } catch (err) {
    checks.pricing = { ok: false, error: err instanceof Error ? err.message : "not loaded" };
  }

  const ready = Object.values(checks).every((c) => c.ok);
  // error details only outside production
  const body = env.isProduction
    ? { status: ready ? "READY" : "NOT_READY" }
    : { status: ready ? "READY" : "NOT_READY", checks };
  res.status(ready ? 200 : 503).json(body);
});

export default router;
