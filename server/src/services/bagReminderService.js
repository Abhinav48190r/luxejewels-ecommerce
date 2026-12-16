// ============================================================
// Abandoned bags: signed-in customers whose bag hasn't changed for a while.
// - Admin list (any bag idle for an hour or more) + manual "Send reminder".
// - Automatic reminder once a bag has been idle for 24 h, at most one every 72 h per
//   customer, never twice for the same untouched bag, and never after they opt out.
// Prices in the email come from the live cart (pricing engine), never stored values.
// ============================================================
import crypto from "crypto";
import prisma from "../config/database.js";
import cartService from "./cartService.js";
import settingsService from "./settingsService.js";
import { sendMail, layout, escapeHtml } from "../utils/mailer.js";

const HOUR = 3600 * 1000;
export const AUTO_AFTER_H = 24;
export const GAP_H = 72;
const httpErr = (m, s = 400) => { const e = new Error(m); e.statusCode = s; return e; };
const siteUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim().replace(/\/$/, "");
export const stopToken = (userId) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(`bag-reminders:${userId}`).digest("hex").slice(0, 32);

async function idleBags(minIdleHours) {
  const groups = await prisma.cartItem.groupBy({ by: ["userId"], _max: { updatedAt: true }, _sum: { quantity: true } });
  const cutoff = Date.now() - minIdleHours * HOUR;
  const idle = groups.filter((g) => g._max.updatedAt && g._max.updatedAt.getTime() <= cutoff);
  if (!idle.length) return [];
  const ids = idle.map((g) => g.userId);
  const [users, reminders] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: ids }, role: "CUSTOMER" }, select: { id: true, name: true, email: true, isActive: true, bagRemindersOff: true } }),
    prisma.cartReminder.findMany({ where: { userId: { in: ids } }, orderBy: { sentAt: "desc" } }),
  ]);
  const lastBy = {};
  for (const r of reminders) if (!lastBy[r.userId]) lastBy[r.userId] = r;
  return idle
    .map((g) => ({ user: users.find((u) => u.id === g.userId), lastChange: g._max.updatedAt, pieces: g._sum.quantity || 0, lastReminder: lastBy[g.userId] || null }))
    .filter((b) => b.user);
}

// why a reminder can't go out right now (null = it can)
function blockReason(b) {
  if (!b.user.isActive) return "Account deactivated";
  if (b.user.bagRemindersOff) return "Customer turned reminders off";
  if (b.lastReminder) {
    if (b.lastReminder.sentAt >= b.lastChange) return "Already reminded about this bag";
    if (Date.now() - b.lastReminder.sentAt.getTime() < GAP_H * HOUR) return `Reminded in the last ${GAP_H} h`;
  }
  return null;
}

class BagReminderService {
  async list() {
    const bags = await idleBags(1);
    const rows = await Promise.all(bags.map(async (b) => {
      const cart = await cartService.getCart(b.user.id).catch(() => null);
      return {
        userId: b.user.id, name: b.user.name, email: b.user.email,
        pieces: cart?.itemCount ?? b.pieces,
        value: cart?.totals?.finalTotal ?? 0,
        items: (cart?.items || []).slice(0, 4).map((i) => i.product?.name || i.kit?.name).filter(Boolean),
        lastChange: b.lastChange,
        idleHours: Math.floor((Date.now() - b.lastChange.getTime()) / HOUR),
        lastReminder: b.lastReminder ? { sentAt: b.lastReminder.sentAt, auto: b.lastReminder.auto } : null,
        blocked: blockReason(b),
      };
    }));
    return rows.sort((a, b) => b.value - a.value);
  }

  async remind(userId, { auto = false } = {}) {
    const [bag] = (await idleBags(auto ? AUTO_AFTER_H : 0)).filter((b) => b.user.id === userId);
    if (!bag) throw httpErr("This customer has nothing waiting in their bag", 404);
    const why = blockReason(bag);
    if (why) throw httpErr(why, 409);
    const cart = await cartService.getCart(userId);
    const items = (cart.items || []).filter((i) => i.available !== false);
    if (!items.length) throw httpErr("Nothing in this bag can be bought right now", 409);
    const { store } = await settingsService.get();
    const site = siteUrl();
    const list = items.slice(0, 5).map((i) => {
      const name = i.product?.name || i.kit?.name || "Piece";
      const img = i.product?.images?.[0]?.url || i.kit?.images?.[0]?.url;
      const price = i.total ?? null;
      return `<tr><td style="padding:8px 0;width:72px">${img ? `<img src="${escapeHtml(img)}" alt="" width="64" height="64" style="border-radius:6px;object-fit:cover">` : ""}</td>
<td style="padding:8px 12px">${escapeHtml(name)}${i.quantity > 1 ? ` ×${i.quantity}` : ""}</td><td style="padding:8px 0;text-align:right;white-space:nowrap">${price ? `₹${Number(price).toLocaleString("en-IN")}` : ""}</td></tr>`;
    }).join("");
    const more = items.length > 5 ? `<p style="margin:8px 0 0;color:#78716c">…and ${items.length - 5} more</p>` : "";
    const stop = `${site}/bag-reminders/stop?u=${userId}&t=${stopToken(userId)}`;
    const body = `<p style="margin:0 0 16px">Hi ${escapeHtml(bag.user.name)}, you left ${cart.itemCount === 1 ? "a piece" : "some pieces"} in your bag. ${"Prices follow today's metal rate, so they may change."}</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">${list}</table>${more}
<p style="margin:16px 0 20px;font-weight:600">Bag total today: ₹${Number(cart.totals.finalTotal).toLocaleString("en-IN")}</p>
<p style="margin:0 0 20px"><a href="${escapeHtml(site)}/cart" style="display:inline-block;background:#A16207;color:#fff;padding:12px 20px;border-radius:4px;text-decoration:none;font-weight:600">Return to your bag</a></p>
<p style="margin:0;color:#78716c;font-size:13px">Not interested? <a href="${escapeHtml(stop)}" style="color:#78716c">Stop bag reminders</a></p>`;
    const r = await sendMail({
      to: bag.user.email,
      subject: `Still thinking it over? Your ${store.storeName} bag is waiting`,
      html: layout({ title: "Your bag is waiting", body, storeName: store.storeName }),
      text: `You left ${cart.itemCount} piece(s) in your bag (₹${cart.totals.finalTotal}). ${site}/cart`,
      kind: "abandoned-cart",
    });
    if (r.status !== "sent") throw httpErr("The email could not be sent", 502);
    await prisma.cartReminder.create({ data: { userId, itemCount: cart.itemCount, value: cart.totals.finalTotal, auto } });
    return { sentTo: bag.user.email, value: cart.totals.finalTotal };
  }

  // hourly job
  async autoRun() {
    const bags = await idleBags(AUTO_AFTER_H);
    let sent = 0;
    for (const b of bags) {
      if (blockReason(b)) continue;
      try { await this.remind(b.user.id, { auto: true }); sent++; } catch { /* skip this one */ }
    }
    return { checked: bags.length, sent };
  }

  async stop(userId, token) {
    const good = typeof token === "string" && token.length === 32 && typeof userId === "string" &&
      crypto.timingSafeEqual(Buffer.from(token), Buffer.from(stopToken(userId)));
    if (!good) throw httpErr("This link is not valid");
    await prisma.user.update({ where: { id: userId }, data: { bagRemindersOff: true } }).catch(() => { throw httpErr("This link is not valid"); });
  }
}

export default new BagReminderService();
