// ============================================================
// Re-price stored listing prices after the Master Panel or a rate changes.
// Detail pages, quotes, cart and orders always price live; this keeps the
// stored basePrice / variant prices (used by listings, sorting, filters) fresh.
// ============================================================
import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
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
    const list = await prisma.product.findMany({ where: { pricingSpec: { not: Prisma.DbNull } }, select: { id: true, name: true, pricingSpec: true } });
    for (const p of list) {
      const spec = p.pricingSpec, code = productCode(E, spec, p.name), opts = E.stoneOptions(spec);
      for (const v of E.physVariants(spec)) {
        let best = null;
        for (const o of opts) {
          const r = E.priceProduct(spec, { v: `${v.mid}:${v.k}`, col: v.col, sz: v.sz, opt: o.key });
          if (!best || (!r.missing && (best.missing || r.total < best.total))) best = r;
        }
        if (best) await prisma.productVariant.updateMany({ where: { productId: p.id, sku: variantSku(code, v) }, data: { price: best.total || 0, metalNetWeight: best.weight || null, weight: best.weight || null } });
      }
      const from = E.fromPriceProduct(spec);
      await prisma.product.update({ where: { id: p.id }, data: { basePrice: from ? from.total : 0 } });
      products++;
    }
    const kits = await prisma.productKit.findMany({ where: { setSpec: { not: Prisma.DbNull } }, select: { id: true, setSpec: true } });
    for (const k of kits) {
      const from = E.fromPriceSet(k.setSpec);
      await prisma.productKit.update({ where: { id: k.id }, data: { basePrice: from ? from.total : 0, totalMetalWeight: from ? from.weight : null } });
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
