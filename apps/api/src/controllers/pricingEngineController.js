import { pricingRepository } from "../repositories/pricingRepository.ts";
import { sendSuccess, sendError } from "../utils/response.js";
import { loadMaster, saveMaster, proposeRate, approvePending, rejectPending, rateHistory, getEngine } from "../pricing/masterStore.js";
import { createEngine, publicQuote } from "@luxe/shared/pricing/engine";
import { takeRenames, applyRenames, renameInSpec, brokenBy, doubleNames } from "@luxe/shared/pricing/masterChanges";
import { quoteDelivery } from "../services/deliveryService.js";

const REQUIRED_KEYS = ["settings", "rates", "metals", "stones", "making", "sizes", "cats", "lists", "tax"];

function checkMasterShape(data) {
  if (!data || typeof data !== "object") return "Master data is missing";
  for (const k of REQUIRED_KEYS) if (!(k in data)) return `Master data is missing "${k}"`;
  if (!Array.isArray(data.metals) || !data.metals.length) return "At least one metal is required";
  if (!Array.isArray(data.cats) || !data.cats.length) return "At least one jewellery type is required";
  if (!Array.isArray(data.tax) || !data.tax.length) return "At least one GST record is required";
  try {
    // smoke test: the engine must be able to price with this master
    const E = createEngine(data);
    E.pRate(data.metals[0].id, data.metals[0].base);
  } catch (e) {
    return "Master data is not valid: " + e.message;
  }
  return null;
}

class PricingEngineController {
  // ---------- PUBLIC ----------
  // Today's selling rates per purity (for the storefront rate ticker etc.)
  async publicRates(req, res, next) {
    try {
      const { master: M, engine: E } = await loadMaster();
      const rates = M.metals.filter((m) => !m.paused).flatMap((m) =>
        m.purities.map((p) => { const r = E.pRate(m.id, p.k); return { metal: m.name, metalId: m.id, purity: p.k, perGram: r ? Math.round(r.sell * 100) / 100 : null }; }),
      );
      const gold = M.metals.find((m) => m.id === "gold");
      sendSuccess(res, "Rates retrieved", { rates, updatedAt: gold ? gold.updated : null });
    } catch (e) { next(e); }
  }

  // Live quote for a saved product or set. Never trusts any price from the client.
  async quote(req, res, next) {
    try {
      const { productId, kitId, selection = {} } = req.body || {};
      const E = await getEngine();
      if (productId) {
        const p = await pricingRepository.activeProductSpec(productId);
        if (!p) return sendError(res, "Product not found", [], 404);
        if (!p.pricingSpec) return sendError(res, "This product is not set up for live pricing yet", [], 422);
        const q = E.priceProduct(p.pricingSpec, selection);
        return sendSuccess(res, "Quote", { ...publicQuote(q), delivery: await quoteDelivery(E, p, q) });
      }
      if (kitId) {
        const k = await pricingRepository.activeKitSpec(kitId);
        if (!k) return sendError(res, "Set not found", [], 404);
        if (!k.setSpec) return sendError(res, "This set is not set up for live pricing yet", [], 422);
        return sendSuccess(res, "Quote", publicQuote(E.priceSet(k.setSpec, selection)));
      }
      return sendError(res, "productId or kitId is required", [], 400);
    } catch (e) { next(e); }
  }

  // ---------- ADMIN ----------
  async getMaster(req, res, next) {
    try {
      const cur = await loadMaster(true);
      const row = await pricingRepository.masterMeta();
      sendSuccess(res, "Master retrieved", { version: cur.version, data: cur.master, updatedAt: row?.updatedAt, updatedBy: row?.updatedBy });
    } catch (e) { next(e); }
  }

  async putMaster(req, res, next) {
    try {
      const { data: edited, version, confirm } = req.body || {};
      const problem = checkMasterShape(edited);
      if (problem) return sendError(res, problem, [], 400);
      // rates are changed only through the rate endpoints (so they are logged and approved)
      const { master: cur, version: curVersion } = await loadMaster(true);
      const { M: data, renames } = takeRenames(edited, cur);
      const known = doubleNames(cur), names = doubleNames(data).filter((x) => !known.includes(x));
      if (names.length) return sendError(res, names[0], [], 400);
      for (const m of data.metals) {
        const old = cur.metals.find((x) => x.id === m.id);
        if (old) { m.rate = old.rate; m.updated = old.updated; }
      }
      data.rates.pending = cur.rates.pending || null;
      // products and sets follow a rename; anything they would lose is shown before it is saved
      const [products, kits] = await Promise.all([pricingRepository.specProducts(), pricingRepository.specKits()]);
      const items = [...products.map((p) => ({ id: p.id, name: p.name, set: false, old: p.pricingSpec })), ...kits.map((k) => ({ id: k.id, name: k.name, set: true, old: k.setSpec }))]
        .map((x) => ({ ...x, spec: renameInSpec(x.old, renames) }));
      const stale = version !== undefined && Number(version) !== curVersion; // saveMaster refuses it
      if (!stale && confirm !== true) {
        const broken = brokenBy(applyRenames(cur, renames), data, items);
        if (broken.length) return sendError(res, `${broken.length} product${broken.length === 1 ? "" : "s"} or sets still use what you removed`, broken, 409);
      }
      const specs = items.filter((x) => x.spec !== x.old).map(({ id, set, spec }) => ({ id, set, spec }));
      const out = await saveMaster(data, { version, userId: req.user.id, specs });
      sendSuccess(res, "Master Panel saved", { ...out, updated: specs.length });
    } catch (e) { next(e); }
  }

  async setRate(req, res, next) {
    try {
      const { metal, rate, source } = req.body || {};
      const out = await proposeRate(metal, rate, { source: source === "api" ? "api" : "typed", userId: req.user.id });
      sendSuccess(res, out.status === "pending" ? "Big move: held for approval" : "Rate applied; every price updated", out);
    } catch (e) { next(e); }
  }

  async approveRate(req, res, next) {
    try { sendSuccess(res, "Rate approved and applied", await approvePending(req.user.id)); } catch (e) { next(e); }
  }

  async rejectRate(req, res, next) {
    try { sendSuccess(res, "Rate rejected", await rejectPending(req.user.id)); } catch (e) { next(e); }
  }

  async rateHistory(req, res, next) {
    try { sendSuccess(res, "Rate history", await rateHistory(parseInt(req.query.limit) || 100)); } catch (e) { next(e); }
  }

  /**
   * Price an UNSAVED product/set from the admin form.
   * body: { kind: 'product'|'set', spec, selection, discount, master? }
   * `master` lets the Master Panel's price checker try unsaved master edits.
   */
  async preview(req, res, next) {
    try {
      const { kind = "product", spec, selection = {}, discount = null, master } = req.body || {};
      if (!spec || typeof spec !== "object") return sendError(res, "spec is required", [], 400);
      let E;
      if (master) {
        const problem = checkMasterShape(master);
        if (problem) return sendError(res, problem, [], 400);
        E = createEngine(master);
      } else E = await getEngine();
      if (kind === "set") {
        return sendSuccess(res, "Preview", { price: E.priceSet(spec, selection, { discount }), options: E.setOptions(spec), errors: E.validateSet(spec), from: E.fromPriceSet(spec) });
      }
      const variants = E.physVariants(spec).map((v) => {
        const r = E.priceProduct(spec, { v: `${v.mid}:${v.k}`, col: v.col, sz: v.sz, opt: selection.opt });
        return { key: v.key, mid: v.mid, k: v.k, col: v.col, sz: v.sz, off: v.off, weight: r.weight, total: r.total, cost: r.cost, marginPct: r.marginPct, missing: r.missing };
      });
      sendSuccess(res, "Preview", {
        price: E.priceProduct(spec, selection, { discount }), options: E.productOptions(spec), errors: E.validateProduct(spec),
        from: E.fromPriceProduct(spec), variants,
      });
    } catch (e) { next(e); }
  }
}

export default new PricingEngineController();
