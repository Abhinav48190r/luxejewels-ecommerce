// ============================================================
// Price alerts ("tell me when this drops to ₹X") and the public metal-rate history.
// Prices always come from the pricing engine — never from the client.
// ============================================================
import crypto from "crypto";
import prisma from "../config/database.js";
import { getEngine, loadMaster } from "../pricing/masterStore.js";
import { publicQuote } from "../pricing/engine.js";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";
import settingsService from "./settingsService.js";

const MAX_ACTIVE_PER_EMAIL = 20;
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const httpErr = (m, s = 400) => { const e = new Error(m); e.statusCode = s; return e; };
const siteUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
export const cancelToken = (id) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(`price-alert:${id}`).digest("hex").slice(0, 32);

// Current price of a product for a selection (falls back to its default options)
async function priceOf(product, selection) {
  if (!product?.pricingSpec) return null;
  const E = await getEngine();
  const q = publicQuote(E.priceProduct(product.pricingSpec, selection || {}));
  if (!q || q.missing || q.error || q.offered === false) return null;
  return round2(q.total);
}

class PriceAlertService {
  async create({ productId, targetPrice, selection, email, user }) {
    const product = await prisma.product.findFirst({ where: { id: productId, isActive: true }, select: { id: true, name: true, pricingSpec: true } });
    if (!product) throw httpErr("Product not found", 404);
    const now = await priceOf(product, selection);
    if (!now) throw httpErr("This piece isn't priced live, so we can't watch its price");
    const target = round2(targetPrice);
    if (!(target > 0)) throw httpErr("Enter the price you'd like to pay");
    if (target >= now) throw httpErr(`Choose a price below today's ₹${now.toLocaleString("en-IN")}`);
    if (target < now * 0.5) throw httpErr("That's more than 50% below today's price — choose a closer target");
    const to = (user?.email || email || "").toLowerCase().trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) throw httpErr("Enter a valid email address");

    const active = await prisma.priceAlert.count({ where: { email: to, notifiedAt: null, cancelledAt: null } });
    if (active >= MAX_ACTIVE_PER_EMAIL) throw httpErr(`You can watch up to ${MAX_ACTIVE_PER_EMAIL} prices at a time`);
    // one active alert per product + email: update it instead of stacking
    const existing = await prisma.priceAlert.findFirst({ where: { email: to, productId, notifiedAt: null, cancelledAt: null } });
    const data = { targetPrice: target, priceAtCreate: now, selection: selection || null, userId: user?.id || null };
    const alert = existing
      ? await prisma.priceAlert.update({ where: { id: existing.id }, data })
      : await prisma.priceAlert.create({ data: { ...data, email: to, productId } });
    return { id: alert.id, targetPrice: target, currentPrice: now, product: product.name };
  }

  async listMine(user) {
    const rows = await prisma.priceAlert.findMany({
      where: { OR: [{ userId: user.id }, { email: user.email }], cancelledAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const products = await prisma.product.findMany({
      where: { id: { in: [...new Set(rows.map((r) => r.productId))] } },
      select: { id: true, name: true, slug: true, isActive: true, pricingSpec: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } },
    });
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    return Promise.all(rows.map(async (r) => {
      const p = byId[r.productId];
      return {
        id: r.id, targetPrice: Number(r.targetPrice), priceAtCreate: Number(r.priceAtCreate), createdAt: r.createdAt,
        notifiedAt: r.notifiedAt, notifiedPrice: r.notifiedPrice ? Number(r.notifiedPrice) : null,
        currentPrice: p?.isActive ? await priceOf(p, r.selection) : null,
        product: p ? { name: p.name, slug: p.slug, image: p.images[0]?.url || null } : null,
      };
    }));
  }

  async cancel(id, user) {
    const r = await prisma.priceAlert.findUnique({ where: { id } });
    if (!r || (r.userId !== user.id && r.email !== user.email)) throw httpErr("Alert not found", 404);
    await prisma.priceAlert.update({ where: { id }, data: { cancelledAt: new Date() } });
  }

  // from the link in the email (no sign-in needed)
  async cancelByToken(id, token) {
    const good = typeof token === "string" && token.length === 32 &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(cancelToken(id)));
    if (!good) throw httpErr("This link is not valid", 400);
    const r = await prisma.priceAlert.findUnique({ where: { id } });
    if (!r) throw httpErr("Alert not found", 404);
    if (!r.cancelledAt) await prisma.priceAlert.update({ where: { id }, data: { cancelledAt: new Date() } });
  }

  // Run after rate changes and on a timer. Sends one mail per alert, then marks it done.
  async checkAll() {
    const alerts = await prisma.priceAlert.findMany({ where: { notifiedAt: null, cancelledAt: null }, take: 500 });
    if (!alerts.length) return { checked: 0, sent: 0 };
    const products = await prisma.product.findMany({
      where: { id: { in: [...new Set(alerts.map((a) => a.productId))] }, isActive: true },
      select: { id: true, name: true, slug: true, pricingSpec: true, images: { where: { isPrimary: true }, take: 1, select: { url: true } } },
    });
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    const { store } = await settingsService.get();
    let sent = 0;
    for (const a of alerts) {
      const p = byId[a.productId];
      if (!p) continue;
      const now = await priceOf(p, a.selection);
      if (!now || now > Number(a.targetPrice)) continue;
      // claim it first so two servers never mail twice
      const claimed = await prisma.priceAlert.updateMany({ where: { id: a.id, notifiedAt: null }, data: { notifiedAt: new Date(), notifiedPrice: now } });
      if (!claimed.count) continue;
      const link = `${siteUrl()}/products/${encodeURIComponent(p.slug)}`;
      const stop = `${siteUrl()}/price-alerts/cancel?id=${a.id}&t=${cancelToken(a.id)}`;
      const body = `<p style="margin:0 0 16px"><b>${escapeHtml(p.name)}</b> is now <b>₹${now.toLocaleString("en-IN")}</b> — at or below the ₹${Number(a.targetPrice).toLocaleString("en-IN")} you asked for (it was ₹${Number(a.priceAtCreate).toLocaleString("en-IN")}).</p>
${p.images[0]?.url ? `<p style="margin:0 0 16px"><img src="${escapeHtml(p.images[0].url)}" alt="" width="240" style="border-radius:6px;max-width:100%"></p>` : ""}
<p style="margin:0 0 20px"><a href="${escapeHtml(link)}" style="display:inline-block;background:#A16207;color:#fff;padding:12px 20px;border-radius:4px;text-decoration:none;font-weight:600">See the piece</a></p>
<p style="margin:0;color:#78716c;font-size:13px">Prices follow the live metal rate and can go up again. This alert is now finished. <a href="${escapeHtml(stop)}" style="color:#78716c">Stop alerts like this</a></p>`;
      await sendMail({
        to: a.email,
        subject: `Price drop: ${p.name} is now ₹${now.toLocaleString("en-IN")}`,
        html: layout({ title: "Your price alert", body, storeName: store.storeName }),
        text: `${p.name} is now ₹${now} (your target ₹${a.targetPrice}). ${link}`,
        kind: "price-alert",
      });
      sent++;
    }
    return { checked: alerts.length, sent };
  }

  // Daily base rate of a metal for the last `days` days, rebuilt from the rate-change log
  // (the rate that applied at the end of each day). Nothing is invented: days without a
  // change carry the previous rate.
  async rateHistory(metalId = "gold", days = 30) {
    const { master: M } = await loadMaster();
    const m = M.metals.find((x) => x.id === metalId && !x.paused);
    if (!m) throw httpErr("Metal not found", 404);
    const span = Math.min(180, Math.max(7, Number(days) || 30));
    const logs = await prisma.pricingRateLog.findMany({ where: { metal: m.name }, orderBy: { createdAt: "asc" } });
    const DAY = 86400000;
    const today = new Date(); today.setHours(23, 59, 59, 999);
    const points = [];
    for (let i = span - 1; i >= 0; i--) {
      const end = new Date(today.getTime() - i * DAY);
      const last = [...logs].reverse().find((l) => l.createdAt <= end);
      const first = logs.find((l) => l.createdAt > end);
      const rate = i === 0 ? Number(m.rate) : last ? Number(last.newRate) : first ? Number(first.oldRate) : Number(m.rate);
      points.push({ date: end.toISOString().slice(0, 10), rate: round2(rate) });
    }
    const start = points[0].rate, now = points[points.length - 1].rate;
    return {
      metal: m.name, purity: m.base, unit: m.unit, points,
      current: now, changePct: start ? round2(((now - start) / start) * 100) : 0,
      changes: logs.filter((l) => l.createdAt >= new Date(today.getTime() - span * DAY)).length,
      updatedAt: m.updated || null,
    };
  }
}

export default new PriceAlertService();
