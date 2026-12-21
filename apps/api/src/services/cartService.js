import { cartRepository as repo, NO_CONFIG } from "../repositories/cartRepository.ts";
import { getEngine } from "../pricing/masterStore.js";
import { stockRepository } from "../repositories/stockRepository.ts";
import { deliveryOf, levelOf, skuOfSelection } from "./deliveryService.js";
import settingsService from "./settingsService.js";
import { couponProblem, couponError } from "./couponRules.ts";
import { CART_MAX_QTY, MADE_TO_ORDER_STOCK, readyPieces, stockState } from "@luxe/shared/catalogue";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const GST_RATE = 0.03;
const DEFAULT_MAKING_PERCENT = 10;
// shipping fee + free-shipping limit come from Admin → Settings (settingsService)

const httpErr = (m, status) => { const e = new Error(m); e.statusCode = status; return e; };

const soldOutMessage = (left) => (left > 0 ? `Only ${left} left in stock` : "This piece is sold out in these options");
const soldOut = (left) => Object.assign(httpErr(soldOutMessage(left), 409), { code: "OUT_OF_STOCK" });

// The engine falls back to defaults for unknown options. For the cart we refuse instead,
// so a customer never silently gets a different size / metal / stone than they picked.
function assertSameChoice(requested = {}, resolved = {}) {
  const names = { v: "metal", col: "colour", sz: "size", opt: "stone" };
  for (const k of Object.keys(names)) {
    if (requested[k] !== undefined && requested[k] !== "" && String(requested[k]) !== String(resolved[k])) {
      throw httpErr(`The chosen ${names[k]} (${requested[k]}) is not available for this item`, 400);
    }
  }
  for (const [id, want] of Object.entries(requested.comps || {})) {
    const got = (resolved.comps || {})[id];
    if (!got) throw httpErr("A chosen part does not exist in this set", 400);
    if (want.on === true && !got.on) throw httpErr("A chosen part cannot be added to this set", 400);
    if (want.count !== undefined && got.on && Number(want.count) !== got.count) throw httpErr(`This set allows a different number of pieces (asked ${want.count})`, 400);
    if (Array.isArray(want.sizes)) {
      want.sizes.slice(0, got.count).forEach((s, i) => {
        if (s !== undefined && s !== "" && String(s) !== String(got.sizes[i])) throw httpErr(`Size ${s} is not available for this part`, 400);
      });
    }
  }
}
// stable JSON (sorted keys) so the same choices always give the same cart line
const stable = (o) =>
  o && typeof o === "object"
    ? Array.isArray(o)
      ? "[" + o.map(stable).join(",") + "]"
      : "{" + Object.keys(o).sort().map((k) => JSON.stringify(k) + ":" + stable(o[k])).join(",") + "}"
    : JSON.stringify(o);
const legacyFallback = (price) => {
  const bp = Number(price) || 0, making = bp * (DEFAULT_MAKING_PERCENT / 100), pre = bp + making, gst = pre * GST_RATE;
  return { metal: round2(bp), wastage: 0, making: round2(making), stones: 0, hallmarking: 0, subtotal: round2(pre), discount: 0, discountPercent: 0, gst: round2(gst), unitTotal: round2(pre + gst), lineTotal: round2(pre + gst), quantity: 1, isCalculated: false };
};
// human-readable summary of the chosen options
function productLabel(E, spec, q) {
  const s = q.selection || {};
  const [mid, k] = String(s.v || "").split(":");
  const parts = [`${E.metalById(mid)?.name || mid} ${k}`, s.col];
  if (s.sz && s.sz !== "—") parts.push(`${E.catById(spec.cat).sizeLabel || "Size"} ${s.sz}`);
  const opt = E.stoneOptions(spec).find((o) => o.key === s.opt);
  if (opt && opt.type !== "none") parts.push(opt.label);
  return parts.filter(Boolean).join(" · ");
}
function setLabel(E, spec, q) {
  const s = q.selection || {};
  const [mid, k] = String(s.v || "").split(":");
  const comps = (q.components || []).filter((c) => c.included).map((c) => {
    const sizes = (c.units || []).map((u) => u.size).filter(Boolean);
    return `${c.name}${c.count > 1 ? " ×" + c.count : ""}${sizes.length ? " (" + sizes.join(", ") + ")" : ""}`;
  });
  const groups = (spec.components || []).flatMap((c) => (c.stones?.has ? c.stones.groups || [] : []));
  const opt = E.stoneOptions({ cat: E.M.cats[0].id, stones: { has: groups.length > 0, groups, offer: spec.stones?.offer || {}, natural: { on: false, list: [] } } }).find((o) => o.key === s.opt);
  return [`${E.metalById(mid)?.name || mid} ${k}`, s.col, opt && opt.type !== "none" ? opt.label : "", comps.join(", ")].filter(Boolean).join(" · ");
}

class CartService {
  // ============================================================
  // GET CART — spec products/sets priced by the engine (single source of truth);
  // old-format items keep the legacy calculation until they are converted.
  // options.couponCode: coupon applied to MAKING CHARGES ONLY (margin floor protected).
  // ============================================================
  async getCart(userId, { couponCode = null } = {}) {
    const cartItems = await repo.linesOf(userId);
    return this.priceCart(cartItems, { couponCode, userId });
  }

  // ============================================================
  // GUEST BAG — same pricing as a signed-in cart, for a bag kept in the browser.
  // items: [{ key, productId | kitId, quantity, selection }]. No coupons for guests.
  // ============================================================
  async quoteGuestBag(rawItems = []) {
    if (!Array.isArray(rawItems)) throw httpErr("items must be a list", 400);
    const items = rawItems.slice(0, 30).map((it, i) => ({
      key: String(it?.key || i).slice(0, 200),
      productId: it?.productId ? String(it.productId) : null,
      kitId: it?.kitId ? String(it.kitId) : null,
      quantity: Math.min(10, Math.max(1, parseInt(it?.quantity) || 1)),
      selection: it?.selection && typeof it.selection === "object" ? it.selection : {},
    })).filter((it) => it.productId || it.kitId);

    const E = await getEngine();
    const [products, kits] = await Promise.all([
      repo.productsForBag(items.filter((i) => i.productId).map((i) => i.productId)),
      repo.kitsForBag(items.filter((i) => i.kitId).map((i) => i.kitId)),
    ]);
    const P = new Map(products.map((p) => [p.id, p]));
    const K = new Map(kits.map((k) => [k.id, k]));

    const cartItems = items.map((it) => {
      const product = it.productId ? P.get(it.productId) || null : null;
      const kit = it.kitId ? K.get(it.kitId) || null : null;
      // a choice that no longer exists makes the line unavailable (same rule as adding to a cart)
      let invalid = !product && !kit;
      try {
        if (kit?.setSpec) assertSameChoice(it.selection, E.priceSet(kit.setSpec, it.selection).selection);
        else if (product?.pricingSpec) assertSameChoice(it.selection, E.priceProduct(product.pricingSpec, it.selection).selection);
      } catch { invalid = true; }
      return { id: it.key, quantity: it.quantity, productId: product?.id || null, kitId: kit?.id || null, variantId: null, variant: null, customConfiguration: it.selection, product, kit, _invalid: invalid };
    }).filter((ci) => ci.product || ci.kit);
    return this.priceCart(cartItems, {});
  }

  async priceCart(cartItems, { couponCode = null, userId = null } = {}) {
    const E = await getEngine();
    const lines = []; // { item, spec?, kind, sel, unit: {pre, making, ...}, engine }

    for (const item of cartItems) {
      const qty = item.quantity || 1;

      // ---------- SET (engine) ----------
      if (item.kit?.setSpec) {
        const q = E.priceSet(item.kit.setSpec, item.customConfiguration || {});
        lines.push({ item, kind: "KIT", engine: "set", spec: item.kit.setSpec, sel: q.selection || item.customConfiguration || {}, q, qty, available: !q.error && !q.missing && item.kit.isActive && !item._invalid });
        continue;
      }
      // ---------- PRODUCT (engine) ----------
      if (item.product?.pricingSpec) {
        const q = E.priceProduct(item.product.pricingSpec, item.customConfiguration || {});
        lines.push({ item, kind: "PRODUCT", engine: "product", spec: item.product.pricingSpec, sel: q.selection || item.customConfiguration || {}, q, qty, available: !q.error && !q.missing && q.offered !== false && item.product.isActive && !item._invalid });
        continue;
      }

      // ---------- not set up for the pricing engine: cannot be ordered ----------
      if (item.kit || item.product) {
        lines.push({ item, kind: item.kit ? "KIT" : "PRODUCT", engine: null, bd: legacyFallback(item.kit?.basePrice ?? item.variant?.price ?? item.product?.basePrice), qty, available: false });
      }
    }

    await this.#addDelivery(E, lines);

    // ---------- coupon: making charges only ----------
    const unitMaking = (l) => (l.engine ? Number(l.q.makingV) || 0 : Number(l.bd.making) || 0);
    const preTotal = lines.filter((l) => l.available).reduce((a, l) => a + (l.engine ? l.q.total : l.bd.unitTotal) * l.qty, 0);
    let coupon = null;
    const alloc = new Map(); // line -> requested discount per unit
    if (couponCode) {
      const code = String(couponCode).trim().toUpperCase();
      const c = await repo.couponByCode(code);
      const userUses = c && userId && c.perUserLimit != null ? await repo.couponUsesBy(userId, c.code) : 0;
      const problem = couponProblem(c, { orderAmount: preTotal, userUses });
      if (problem) throw couponError(problem);
      const eligible = lines.filter((l) => l.available && unitMaking(l) > 0);
      const makingTotal = eligible.reduce((a, l) => a + unitMaking(l) * l.qty, 0);
      let requested = c.discountType === "PERCENTAGE" ? (makingTotal * Number(c.discountValue)) / 100 : Number(c.discountValue);
      if (c.maximumDiscount) requested = Math.min(requested, Number(c.maximumDiscount));
      requested = Math.min(requested, makingTotal);
      for (const l of eligible) alloc.set(l, makingTotal ? (requested * (unitMaking(l) * l.qty)) / makingTotal / l.qty : 0);
      coupon = { code: c.code, type: c.discountType, value: Number(c.discountValue), requested: round2(requested), discount: 0, note: "", perUserLimit: c.perUserLimit ?? null };
    }

    // ---------- build items + totals ----------
    const items = [];
    const totals = { metal: 0, wastage: 0, making: 0, stones: 0, hallmarking: 0, subtotal: 0, discount: 0, gst: 0, grandTotal: 0 };
    for (const l of lines) {
      const { item, qty } = l;
      let bd, label = "", snapshot = null;
      const want = alloc.get(l) || 0;
      if (l.engine) {
        const q = want > 0 ? (l.engine === "set" ? E.priceSet(l.spec, l.sel, { discount: { type: "flat", value: want } }) : E.priceProduct(l.spec, l.sel, { discount: { type: "flat", value: want } })) : l.q;
        if (want > q.discount + 0.5 && coupon && q.discountNote) coupon.note = q.discountNote;
        const other = (q.lines || []).filter((x) => x.k === "other").reduce((a, x) => a + x.value, 0);
        bd = {
          metal: q.metalV, wastage: 0, making: q.makingV, stones: q.stoneV, hallmarking: round2(other),
          subtotal: q.pre, discount: q.discount, discountPercent: 0, gst: q.gst, unitTotal: q.total, lineTotal: round2(q.total * qty),
          quantity: qty, isCalculated: true, customer: q.customer, lines: (q.lines || []).map(({ k, label, value }) => ({ k, label, value })), weight: q.weight,
        };
        label = l.engine === "set" ? setLabel(E, l.spec, q) : productLabel(E, l.spec, q);
        snapshot = { engine: l.engine, selection: q.selection, components: q.components || null, weight: q.weight, lines: (q.lines || []).map(({ k, label, value }) => ({ k, label, value })), customer: q.customer, rate: q.ratePerGram || null, at: new Date().toISOString() };
      } else {
        const disc = Math.min(want, Number(l.bd.making) || 0);
        const sub = Number(l.bd.subtotal), gst = round2((sub - disc) * GST_RATE), unit = round2(sub - disc + gst);
        bd = { ...l.bd, discount: round2(disc), gst, unitTotal: unit, lineTotal: round2(unit * qty), quantity: qty };
      }
      if (coupon) coupon.discount += bd.discount * qty;

      const base = { id: item.id, quantity: qty, price: bd.unitTotal, total: bd.lineTotal, priceBreakdown: bd, customConfiguration: item.customConfiguration, configLabel: label, snapshot, available: l.available, delivery: l.delivery || null, ...(l.stockProblem ? { problem: l.stockProblem } : {}) };
      if (l.kind === "KIT") {
        items.push({ ...base, type: "KIT", kitId: item.kitId, productId: null, variantId: null, product: null, variant: null,
          kit: { id: item.kit.id, name: item.kit.name, slug: item.kit.slug, image: item.kit.images?.[0]?.url || null, kitType: item.kit.kitType, componentCount: l.engine ? (l.q.components || []).filter((c) => c.included).length : item.kit.components?.length || 0 } });
      } else {
        items.push({ ...base, type: "PRODUCT", productId: item.productId, variantId: item.variantId, kitId: null, kit: null, variant: item.variant,
          product: { id: item.product.id, name: item.product.name, slug: item.product.slug, image: item.product.images?.[0]?.url || null, category: item.product.category } });
      }
      if (!l.available) continue;
      totals.metal += (bd.metal || 0) * qty;
      totals.making += (bd.making || 0) * qty;
      totals.stones += (bd.stones || 0) * qty;
      totals.hallmarking += (bd.hallmarking || 0) * qty;
      totals.subtotal += (bd.subtotal || 0) * qty;
      totals.discount += (bd.discount || 0) * qty;
      totals.gst += (bd.gst || 0) * qty;
      totals.grandTotal += bd.lineTotal;
    }
    if (coupon) { coupon.discount = round2(coupon.discount); if (!coupon.note && coupon.discount + 0.5 < coupon.requested) coupon.note = "Discount limited to protect the minimum margin"; }

    // free shipping is judged on what the customer pays for the goods, after any coupon
    const timed = lines.filter((l) => l.available && l.delivery);
    const { fee: shippingFee, freeAbove } = await settingsService.shippingFor(Math.max(0, totals.subtotal - totals.discount));
    return {
      items,
      subtotal: round2(totals.subtotal),
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      unavailableCount: items.filter((i) => !i.available).length,
      // everything ships together, so the slowest line sets the date
      delivery: timed.length ? { minDays: Math.max(...timed.map((l) => l.delivery.minDays)), maxDays: Math.max(...timed.map((l) => l.delivery.maxDays)) } : null,
      coupon,
      totals: {
        metal: round2(totals.metal), making: round2(totals.making), stones: round2(totals.stones), hallmarking: round2(totals.hallmarking),
        subtotal: round2(totals.subtotal), discount: round2(totals.discount), taxableValue: round2(totals.subtotal - totals.discount),
        gst: round2(totals.gst), grandTotal: round2(totals.grandTotal), shippingFee, freeShippingAbove: freeAbove,
        finalTotal: round2(totals.grandTotal + shippingFee),
      },
    };
  }

  /**
   * Ready to ship, made to order or sold out for every line, in bag order: two lines of the same
   * piece (say, with different stones) share its ready stock, as they do when the order is placed.
   */
  async #addDelivery(E, lines) {
    const { shipping } = await settingsService.get();
    const pieces = lines.filter((l) => l.engine === "product" && l.available);
    for (const l of pieces) l.sku = skuOfSelection(E, l.spec, l.item.product.name, l.sel);
    const [byId, bySku] = await Promise.all([
      stockRepository.byIds(pieces.map((l) => l.item.variantId).filter(Boolean)),
      stockRepository.bySkus(pieces.filter((l) => !l.item.variantId).map((l) => l.sku)),
    ]);
    const taken = new Map();
    for (const l of pieces) {
      const row = l.item.variantId ? byId.find((v) => v.id === l.item.variantId) : bySku.find((v) => v.sku === l.sku);
      const level = levelOf(row);
      if (row && level.stockQuantity < MADE_TO_ORDER_STOCK) level.stockQuantity = Math.max(0, level.stockQuantity - (taken.get(row.id) || 0));
      l.delivery = deliveryOf(level, l.spec, shipping, l.qty);
      if (row && l.delivery.state === "ready") taken.set(row.id, (taken.get(row.id) || 0) + l.qty);
      if (l.delivery.state === "out") {
        l.available = false;
        l.stockProblem = soldOutMessage(l.delivery.left);
      }
    }
    // sets are put together to order; they have no making time of their own yet
    for (const l of lines) if (l.engine === "set" && l.available) l.delivery = deliveryOf({ stockQuantity: MADE_TO_ORDER_STOCK }, null, shipping);
  }

  /** Refuses more ready pieces than there are, unless the piece can also be made. */
  async #checkStock(variantId, quantity) {
    if (!variantId) return;
    const [row] = await stockRepository.byIds([variantId]);
    const level = levelOf(row);
    if (stockState(level, quantity) === "out") throw soldOut(readyPieces(level));
  }

  // ============================================================
  // ADD TO CART — `selection` = the customer's choices (metal, colour, size, stone,
  // set components). The server resolves and validates it; prices are never sent.
  // ============================================================
  async addToCart(userId, productId, variantId, quantity = 1, kitId = null, selection = null) {
    const E = await getEngine();
    let data, configKey;

    if (kitId) {
      const kit = await repo.activeKit(kitId);
      if (!kit) throw new Error("Kit not found or unavailable");
      if (kit.setSpec) {
        const q = E.priceSet(kit.setSpec, selection || {});
        if (q.error || q.missing) throw httpErr("This set can't be ordered with these options right now", 400); assertSameChoice(selection || {}, q.selection);
        configKey = `k:${kit.id}:${stable(q.selection)}`;
        data = { kitId: kit.id, productId: null, variantId: null, customConfiguration: q.selection };
      } else {
        configKey = `k:${kit.id}:legacy`;
        data = { kitId: kit.id, productId: null, variantId: null, customConfiguration: NO_CONFIG };
      }
    } else {
      if (!productId) throw new Error("Either productId or kitId is required");
      const product = await repo.activeProduct(productId);
      if (!product) throw new Error("Product not found");
      if (product.pricingSpec) {
        const q = E.priceProduct(product.pricingSpec, selection || {});
        if (q.error || q.missing) throw httpErr("This product can't be ordered with these options right now", 400); assertSameChoice(selection || {}, q.selection);
        if (q.offered === false) throw httpErr("This combination is not available", 400);
        const s = q.selection;
        const v = await repo.variantBySku(productId, skuOfSelection(E, product.pricingSpec, product.name, s));
        configKey = `p:${productId}:${s.v}|${s.col}|${s.sz}|${s.opt}`;
        data = { productId, variantId: v?.id || null, kitId: null, customConfiguration: s };
      } else {
        if (variantId) {
          const variant = await repo.activeVariant(productId, variantId);
          if (!variant) throw new Error("Variant not found");
        }
        configKey = `p:${productId}:${variantId || ""}`;
        data = { productId, variantId: variantId || null, kitId: null, customConfiguration: NO_CONFIG };
      }
    }

    // the same piece with the same choices is one line, never more than CART_MAX_QTY
    const existing = await repo.findByConfig(userId, configKey);
    const total = Math.min(CART_MAX_QTY, (existing?.quantity || 0) + quantity);
    await this.#checkStock(data.variantId, total);
    if (existing) return repo.setQuantity(existing.id, total);
    return repo.createLine(userId, total, configKey, data);
  }

  async updateCartItem(userId, itemId, quantity) {
    const item = await repo.findLine(userId, itemId);
    if (!item) throw new Error("Cart item not found");
    if (quantity <= 0) {
      await repo.removeLine(item.id);
      return { message: "Item removed from cart" };
    }
    const total = Math.min(CART_MAX_QTY, quantity);
    if (total > item.quantity) await this.#checkStock(item.variantId, total); // fewer is always fine
    return repo.setQuantity(item.id, total);
  }

  /**
   * On sign-in the browser's bag joins the account's in one call. Each line goes through the same
   * checks as adding it by hand; lines that can't be added come back with the reason.
   * items: [{ key, productId | kitId, quantity, selection }]
   */
  async mergeGuestBag(userId, rawItems = []) {
    if (!Array.isArray(rawItems)) throw httpErr("items must be a list", 400);
    const failed = [];
    let added = 0;
    for (const [i, it] of rawItems.slice(0, 30).entries()) {
      const key = String(it?.key ?? i).slice(0, 200);
      const productId = it?.productId ? String(it.productId) : null;
      const kitId = it?.kitId ? String(it.kitId) : null;
      const quantity = Math.min(CART_MAX_QTY, Math.max(1, parseInt(it?.quantity) || 1));
      const selection = it?.selection && typeof it.selection === "object" ? it.selection : null;
      if (!productId && !kitId) { failed.push({ key, reason: "Nothing to add" }); continue; }
      try {
        await this.addToCart(userId, productId, null, quantity, kitId, selection);
        added++;
      } catch (e) {
        failed.push({ key, reason: e.message || "This piece is no longer available" });
      }
    }
    return { added, failed };
  }

  async removeCartItem(userId, itemId) {
    const item = await repo.findLine(userId, itemId);
    if (!item) throw new Error("Cart item not found");
    await repo.removeLine(item.id);
    return { message: "Item removed from cart" };
  }

  async clearCart(userId) {
    await repo.clear(userId);
    return { message: "Cart cleared" };
  }
}

export default new CartService();
