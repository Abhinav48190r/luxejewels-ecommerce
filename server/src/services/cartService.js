import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { getEngine } from "../pricing/masterStore.js";
import { productCode, variantSku } from "../pricing/productSpecService.js";
import settingsService from "./settingsService.js";

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const num = (v, fallback = 0) => {
  const n = parseFloat(v);
  return isNaN(n) ? fallback : n;
};
const GST_RATE = 0.03;
const HALLMARK_FEE = 45;
const DEFAULT_MAKING_PERCENT = 10;
// shipping fee + free-shipping limit come from Admin → Settings (settingsService)

const httpErr = (m, status) => { const e = new Error(m); e.statusCode = status; return e; };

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
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: {
        product: { include: { images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 }, category: true } },
        variant: true,
        kit: {
          include: {
            images: { where: { isPrimary: true }, take: 1 },
            components: { include: { stones: true } },
          },
        },
      },
    });
    return this.priceCart(cartItems, { couponCode });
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
      prisma.product.findMany({ where: { id: { in: items.filter((i) => i.productId).map((i) => i.productId) } }, include: { images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 }, category: true } }),
      prisma.productKit.findMany({ where: { id: { in: items.filter((i) => i.kitId).map((i) => i.kitId) } }, include: { images: { where: { isPrimary: true }, take: 1 }, components: { include: { stones: true } } } }),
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

  async priceCart(cartItems, { couponCode = null } = {}) {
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

    // ---------- coupon: making charges only ----------
    const unitMaking = (l) => (l.engine ? Number(l.q.makingV) || 0 : Number(l.bd.making) || 0);
    const preTotal = lines.filter((l) => l.available).reduce((a, l) => a + (l.engine ? l.q.total : l.bd.unitTotal) * l.qty, 0);
    let coupon = null;
    const alloc = new Map(); // line -> requested discount per unit
    if (couponCode) {
      const code = String(couponCode).trim().toUpperCase();
      const c = await prisma.coupon.findUnique({ where: { code } });
      if (!c || !c.isActive) throw httpErr("Invalid coupon code", 400);
      const now = new Date();
      if (now < c.startDate) throw httpErr("Coupon is not yet active", 400);
      if (now > c.expiryDate) throw httpErr("Coupon has expired", 400);
      if (c.usedCount >= c.usageLimit) throw httpErr("Coupon usage limit reached", 400);
      if (c.minimumOrderAmount && preTotal < Number(c.minimumOrderAmount)) throw httpErr(`Minimum order amount for this coupon is ₹${Number(c.minimumOrderAmount).toLocaleString("en-IN")}`, 400);
      const eligible = lines.filter((l) => l.available && unitMaking(l) > 0);
      const makingTotal = eligible.reduce((a, l) => a + unitMaking(l) * l.qty, 0);
      let requested = c.discountType === "PERCENTAGE" ? (makingTotal * Number(c.discountValue)) / 100 : Number(c.discountValue);
      if (c.maximumDiscount) requested = Math.min(requested, Number(c.maximumDiscount));
      requested = Math.min(requested, makingTotal);
      for (const l of eligible) alloc.set(l, makingTotal ? (requested * (unitMaking(l) * l.qty)) / makingTotal / l.qty : 0);
      coupon = { code: c.code, type: c.discountType, value: Number(c.discountValue), requested: round2(requested), discount: 0, note: "" };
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

      const base = { id: item.id, quantity: qty, price: bd.unitTotal, total: bd.lineTotal, priceBreakdown: bd, customConfiguration: item.customConfiguration, configLabel: label, snapshot, available: l.available };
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

    const { fee: shippingFee, freeAbove } = await settingsService.shippingFor(totals.subtotal);
    return {
      items,
      subtotal: round2(totals.subtotal),
      itemCount: items.reduce((s, i) => s + i.quantity, 0),
      unavailableCount: items.filter((i) => !i.available).length,
      coupon,
      totals: {
        metal: round2(totals.metal), making: round2(totals.making), stones: round2(totals.stones), hallmarking: round2(totals.hallmarking),
        subtotal: round2(totals.subtotal), discount: round2(totals.discount), taxableValue: round2(totals.subtotal - totals.discount),
        gst: round2(totals.gst), grandTotal: round2(totals.grandTotal), shippingFee, freeShippingAbove: freeAbove,
        finalTotal: round2(totals.grandTotal + shippingFee),
      },
    };
  }

  // ============================================================
  // ADD TO CART — `selection` = the customer's choices (metal, colour, size, stone,
  // set components). The server resolves and validates it; prices are never sent.
  // ============================================================
  async addToCart(userId, productId, variantId, quantity = 1, kitId = null, selection = null) {
    const E = await getEngine();
    let data, configKey;

    if (kitId) {
      const kit = await prisma.productKit.findFirst({ where: { id: kitId, isActive: true }, select: { id: true, setSpec: true } });
      if (!kit) throw new Error("Kit not found or unavailable");
      if (kit.setSpec) {
        const q = E.priceSet(kit.setSpec, selection || {});
        if (q.error || q.missing) throw httpErr("This set can't be ordered with these options right now", 400); assertSameChoice(selection || {}, q.selection);
        configKey = `k:${kit.id}:${stable(q.selection)}`;
        data = { kitId: kit.id, productId: null, variantId: null, customConfiguration: q.selection };
      } else {
        configKey = `k:${kit.id}:legacy`;
        data = { kitId: kit.id, productId: null, variantId: null, customConfiguration: Prisma.DbNull };
      }
    } else {
      if (!productId) throw new Error("Either productId or kitId is required");
      const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true, name: true, pricingSpec: true } });
      if (!product) throw new Error("Product not found");
      if (product.pricingSpec) {
        const q = E.priceProduct(product.pricingSpec, selection || {});
        if (q.error || q.missing) throw httpErr("This product can't be ordered with these options right now", 400); assertSameChoice(selection || {}, q.selection);
        if (q.offered === false) throw httpErr("This combination is not available", 400);
        const s = q.selection;
        const [, k] = s.v.split(":");
        const sku = variantSku(productCode(E, product.pricingSpec, product.name), { k, col: s.col, sz: s.sz });
        const v = await prisma.productVariant.findFirst({ where: { productId, sku }, select: { id: true } });
        configKey = `p:${productId}:${s.v}|${s.col}|${s.sz}|${s.opt}`;
        data = { productId, variantId: v?.id || null, kitId: null, customConfiguration: s };
      } else {
        if (variantId) {
          const variant = await prisma.productVariant.findFirst({ where: { id: variantId, productId, isActive: true } });
          if (!variant) throw new Error("Variant not found");
        }
        configKey = `p:${productId}:${variantId || ""}`;
        data = { productId, variantId: variantId || null, kitId: null, customConfiguration: Prisma.DbNull };
      }
    }

    const existing = await prisma.cartItem.findFirst({ where: { userId, configKey } });
    if (existing) {
      return prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: Math.min(100, existing.quantity + quantity) } });
    }
    return prisma.cartItem.create({ data: { userId, quantity, configKey, ...data } });
  }

  async updateCartItem(userId, itemId, quantity) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!item) throw new Error("Cart item not found");

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
      return { message: "Item removed from cart" };
    }
    return await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
  }

  async removeCartItem(userId, itemId) {
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!item) throw new Error("Cart item not found");
    await prisma.cartItem.delete({ where: { id: itemId } });
    return { message: "Item removed from cart" };
  }

  async clearCart(userId) {
    await prisma.cartItem.deleteMany({ where: { userId } });
    return { message: "Cart cleared" };
  }
}

export default new CartService();
