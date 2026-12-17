// ============================================================
// Re-price stored listing prices after the Master Panel or a rate changes.
// Detail pages, quotes, cart and orders always price live; this keeps the
// stored basePrice / variant prices (used by listings, sorting, filters) fresh.
// ============================================================
import { pricingRepository as repo } from "../repositories/pricingRepository.ts";
import { getEngine } from "./masterStore.js";
import { productCode, variantSku } from "./productSpecService.js";
import { invalidateProductCache } from "../utils/cache.js";
import cache from "../utils/cache.js";

let running = false, again = false;

export async function repriceAll() {
  if (running) { again = true; return; }
  running = true;
  const t0 = Date.now();
  let products = 0, sets = 0;
  try {
    const E = await getEngine();
    const list = await repo.specProducts();
    for (const p of list) {
      const spec = p.pricingSpec, code = productCode(E, spec, p.name), opts = E.stoneOptions(spec);
      for (const v of E.physVariants(spec)) {
        let best = null;
        for (const o of opts) {
          const r = E.priceProduct(spec, { v: `${v.mid}:${v.k}`, col: v.col, sz: v.sz, opt: o.key });
          if (!best || (!r.missing && (best.missing || r.total < best.total))) best = r;
        }
        if (best) await repo.setVariantPrice(p.id, variantSku(code, v), best.total || 0, best.weight || null);
      }
      const from = E.fromPriceProduct(spec);
      await repo.setProductBasePrice(p.id, from ? from.total : 0);
      products++;
    }
    const kits = await repo.specKits();
    for (const k of kits) {
      const from = E.fromPriceSet(k.setSpec);
      await repo.setKitBasePrice(k.id, from ? from.total : 0, from ? from.weight : null);
      sets++;
    }
    invalidateProductCache();
    cache.invalidatePrefix("kits:");
    console.log(`💱 Re-priced ${products} products and ${sets} sets in ${Date.now() - t0} ms`);
  } catch (e) {
    console.error("Re-pricing failed:", e.message);
  } finally {
    running = false;
    if (again) { again = false; repriceAll(); }
  }
}
