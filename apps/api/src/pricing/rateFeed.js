// ============================================================
// Daily metal-rate feed (Admin → Pricing Master → "Where the rate comes from: Rate API").
// Source: international spot prices in USD per troy ounce (api.gold-api.com) and the
// USD→INR rate (open.er-api.com) — both free, no key. Converted to the store's base unit
// and purity, plus the import-duty % set in the Master Panel. Every new rate still goes
// through proposeRate(), so big moves wait for a person to approve them.
// ============================================================
import { loadMaster, proposeRate, setFeedStatus } from "./masterStore.js";

const TROY_OZ_G = 31.1034768;
const SYMBOL = { AU: "XAU", AG: "XAG", PT: "XPT", PD: "XPD" };
const UNIT_G = { g: 1, "10g": 10, kg: 1000 };

async function getJson(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export async function fetchSpot(codes) {
  const fx = await getJson("https://open.er-api.com/v6/latest/USD");
  const usdInr = Number(fx?.rates?.INR);
  if (!(usdInr > 0)) throw new Error("No USD→INR rate in the reply");
  const prices = {};
  for (const code of codes) {
    const sym = SYMBOL[code];
    if (!sym) continue;
    const p = await getJson(`https://api.gold-api.com/price/${sym}`);
    if (Number(p?.price) > 0) prices[code] = { usdPerOz: Number(p.price), at: p.updatedAt || null };
  }
  return { usdInr, prices };
}

/** Fetch and propose new base rates. force=true runs even when the source is "manual". */
export async function runFeed({ userId = null, force = false } = {}) {
  const { master: M } = await loadMaster(true);
  if (!force && M.rates.source !== "api") return { skipped: "Rate source is set to manual" };
  const duty = Number(M.rates.duty ?? 6);
  const metals = M.metals.filter((m) => !m.paused && SYMBOL[m.code] && UNIT_G[m.unit]);
  const status = { at: new Date().toISOString(), ok: false, results: [], usdInr: null, duty };
  try {
    const { usdInr, prices } = await fetchSpot(metals.map((m) => m.code));
    status.usdInr = usdInr;
    let pendingTaken = !!M.rates.pending;
    for (const m of metals) {
      const p = prices[m.code];
      if (!p) { status.results.push({ metal: m.name, status: "no price" }); continue; }
      const basePct = Number(m.purities.find((x) => x.k === m.base)?.pct || 100);
      const perGramPure = (p.usdPerOz / TROY_OZ_G) * usdInr * (1 + duty / 100);
      const rate = Math.round(perGramPure * (basePct / 100) * UNIT_G[m.unit]);
      const old = Number(m.rate) || 0;
      const pct = old ? ((rate - old) / old) * 100 : 0;
      // only one rate can wait for approval at a time; others wait for the next fetch
      if (old && Math.abs(pct) > Number(M.rates.alertPct) && pendingTaken) {
        status.results.push({ metal: m.name, rate, old, pct: Math.round(pct * 100) / 100, status: "held — approve the waiting rate first" });
        continue;
      }
      if (rate === old) { status.results.push({ metal: m.name, rate, old, pct: 0, status: "unchanged" }); continue; }
      const r = await proposeRate(m.id, rate, { source: "api", userId });
      if (r.status === "pending") pendingTaken = true;
      status.results.push({ metal: m.name, rate, old, pct: Math.round(pct * 100) / 100, status: r.status });
    }
    status.ok = true;
  } catch (e) {
    status.error = e.name === "AbortError" ? "The rate service took too long" : e.message;
  }
  await setFeedStatus(status, userId);
  return status;
}

// Called every few minutes: fetch once a day after the configured time (server local time).
export async function maybeRunDaily() {
  const { master: M } = await loadMaster();
  if (M.rates.source !== "api") return null;
  const [h, mi] = String(M.rates.fetchAt || "09:30").split(":").map(Number);
  const now = new Date();
  const due = new Date(now); due.setHours(h || 0, mi || 0, 0, 0);
  const last = M.rates.lastFetch?.at ? new Date(M.rates.lastFetch.at) : null;
  const doneToday = last && last.toDateString() === now.toDateString() && last >= due;
  if (now < due || doneToday) return null;
  return runFeed();
}
