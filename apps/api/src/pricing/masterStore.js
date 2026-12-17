// ============================================================
// Master Panel storage: one JSON document in PricingMaster ("main").
// Keeps an in-memory copy + a ready engine; reloads when the version changes.
// ============================================================
import prisma from "../config/database.js";
import { defaultMaster } from "@luxe/shared/pricing/defaults";
import { createEngine, num } from "@luxe/shared/pricing/engine";
import { invalidateProductCache } from "../utils/cache.js";
import cache from "../utils/cache.js";

let current = null; // { version, master, engine, loadedAt }
const RELOAD_MS = 30 * 1000; // pick up edits made by another server instance

// Build the first master from the old PricingConfig rows so prices don't jump.
async function initialMaster() {
  const M = defaultMaster();
  try {
    const rows = await prisma.pricingConfig.findMany({ where: { isActive: true } });
    const find = (metal, pur) => rows.find((r) => r.metalType.toLowerCase() === metal && String(r.purity).toUpperCase() === pur);
    const set = (id, row, toUnit) => {
      if (!row) return;
      const m = M.metals.find((x) => x.id === id);
      // old model: ratePerGram is the pure rate; × purityFactor = rate of that purity
      const perG = num(row.ratePerGram) * num(row.purityFactor);
      m.rate = Math.round(perG * toUnit);
      m.updated = new Date().toISOString();
    };
    set("gold", find("gold", "24K"), 10);
    set("silver", find("silver", "999"), 1000);
    set("platinum", find("platinum", "950"), 1);
  } catch (e) {
    console.warn("PricingMaster: could not read old rates, using sample rates", e.message);
  }
  return M;
}

export async function loadMaster(force = false) {
  if (current && !force && Date.now() - current.loadedAt < RELOAD_MS) return current;
  // cheap version check first; the (large) master JSON is only read when it changed
  if (current) {
    const v = await prisma.pricingMaster.findUnique({ where: { id: "main" }, select: { version: true } });
    if (v && v.version === current.version) { current.loadedAt = Date.now(); return current; }
  }
  let row = await prisma.pricingMaster.findUnique({ where: { id: "main" } });
  if (!row) {
    const data = await initialMaster();
    row = await prisma.pricingMaster.create({ data: { id: "main", data, version: 1, updatedBy: "system:init" } });
  }
  if (!current || current.version !== row.version) {
    current = { version: row.version, master: row.data, engine: createEngine(row.data), loadedAt: Date.now() };
  } else current.loadedAt = Date.now();
  return current;
}

export async function getEngine() {
  return (await loadMaster()).engine;
}

function clearPriceCaches() {
  invalidateProductCache();
  cache.invalidatePrefix("kits:");
}

// Optimistic concurrency: the editor sends back the version it loaded.
export async function saveMaster(data, { version, userId }) {
  const row = await prisma.pricingMaster.findUnique({ where: { id: "main" } });
  if (row && version !== undefined && Number(version) !== row.version) {
    const err = new Error("The Master Panel was changed by someone else. Reload it and try again.");
    err.statusCode = 409;
    throw err;
  }
  const next = (row ? row.version : 0) + 1;
  await prisma.pricingMaster.upsert({
    where: { id: "main" },
    update: { data, version: next, updatedBy: userId || null },
    create: { id: "main", data, version: next, updatedBy: userId || null },
  });
  current = { version: next, master: data, engine: createEngine(data), loadedAt: Date.now() };
  clearPriceCaches();
  // prices moved: see whether any price alert is now due (loaded lazily to avoid an import cycle)
  import("../services/priceAlertService.js").then((m) => m.default.checkAll()).catch((e) => console.warn("price alerts:", e.message));
  // refresh stored listing prices in the background (lazy import avoids a module cycle)
  import("./reprice.js").then((m) => m.repriceAll()).catch((e) => console.error("Re-pricing not started:", e.message));
  return { version: next };
}

async function mutate(fn, userId) {
  const { master, version } = await loadMaster(true);
  const data = JSON.parse(JSON.stringify(master));
  const result = await fn(data);
  const saved = await saveMaster(data, { version, userId });
  return { ...result, version: saved.version };
}

/**
 * Type / fetch a new base rate for a metal. Big moves (> alertPct) wait for approval.
 */
export async function proposeRate(metalId, newRate, { source = "typed", userId } = {}) {
  const v = num(newRate);
  if (!(v > 0)) { const e = new Error("Rate must be a positive number"); e.statusCode = 400; throw e; }
  return mutate(async (M) => {
    const m = M.metals.find((x) => x.id === metalId);
    if (!m) { const e = new Error("Metal not found"); e.statusCode = 404; throw e; }
    const old = num(m.rate), pct = old ? ((v - old) / old) * 100 : 0;
    if (old && Math.abs(pct) > num(M.rates.alertPct)) {
      M.rates.pending = { metal: metalId, old, new: v, pct: Math.round(pct * 100) / 100, src: source, at: new Date().toISOString(), by: userId || null };
      return { status: "pending", pct };
    }
    await applyRate(M, metalId, v, source, userId);
    return { status: "applied", pct };
  }, userId);
}

async function applyRate(M, metalId, v, source, userId) {
  const m = M.metals.find((x) => x.id === metalId);
  const old = num(m.rate);
  m.rate = v;
  m.updated = new Date().toISOString();
  await prisma.pricingRateLog.create({ data: { metal: m.name, purity: m.base, unit: m.unit, oldRate: old, newRate: v, source, userId: userId || null } });
}

export async function approvePending(userId) {
  return mutate(async (M) => {
    const P = M.rates.pending;
    if (!P) { const e = new Error("Nothing is waiting for approval"); e.statusCode = 400; throw e; }
    await applyRate(M, P.metal, P.new, `${P.src}, approved`, userId);
    M.rates.pending = null;
    return { status: "applied" };
  }, userId);
}

export async function rejectPending(userId) {
  return mutate(async (M) => {
    if (!M.rates.pending) { const e = new Error("Nothing is waiting for approval"); e.statusCode = 400; throw e; }
    M.rates.pending = null;
    return { status: "rejected" };
  }, userId);
}

export async function rateHistory(limit = 100) {
  return prisma.pricingRateLog.findMany({ orderBy: { createdAt: "desc" }, take: Math.min(500, Math.max(1, limit)) });
}

// Result of the last automatic rate fetch, shown in Admin → Pricing Master
export async function setFeedStatus(status, userId) {
  return mutate(async (M) => { M.rates.lastFetch = status; return { status: "saved" }; }, userId);
}
