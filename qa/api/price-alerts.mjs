import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
// Feature A (rate history + price alerts) API checks.
const B = API;
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(c ? "PASS" : "FAIL", n, i ? "— " + i : ""); };
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const h = (await call("GET", "/pricing/history?metal=silver&days=7")).j.data;
ok("history for silver, 7 days", h?.points?.length === 7 && h.metal === "Silver", `${h?.points?.length} points`);
const big = (await call("GET", "/pricing/history?days=9999")).j.data;
ok("history length is capped", big?.points?.length === 180, String(big?.points?.length));

const pd = (await call("GET", "/products/sparkle-nose-pin")).j.data;
const price = pd.pricing.quote.total;
const sel = pd.pricing.quote.selection;
const above = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: price + 10, selection: sel }, T);
ok("target above today's price refused", above.s === 400, above.j.message);
const tooLow = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: Math.round(price * 0.3), selection: sel }, T);
ok("unrealistic target refused", tooLow.s === 400, tooLow.j.message);
const fake = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: price - 100, selection: sel, currentPrice: 1 }, T);
ok("customer alert created (server price used)", fake.s === 201 && fake.j.data.currentPrice === price, `today ₹${fake.j.data?.currentPrice}`);
const again = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: price - 200, selection: sel }, T);
const mine = (await call("GET", "/price-alerts/mine", null, T)).j.data || [];
ok("same piece again updates, not duplicates", again.s === 201 && mine.filter((a) => a.product?.slug === "sparkle-nose-pin").length === 1, `${mine.length} alert(s)`);
const guestBad = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: price - 100, email: "nope" });
ok("guest needs a valid email", guestBad.s === 400, guestBad.j.message);
const guest = await call("POST", "/price-alerts", { productId: pd.id, targetPrice: price - 100, email: "qa.alert@example.com" });
ok("guest alert created", guest.s === 201);
const noAuthList = await call("GET", "/price-alerts/mine");
ok("list needs sign-in", noAuthList.s === 401);
const other = await call("DELETE", `/price-alerts/${guest.j.data.id}`, null, T);
ok("can't delete someone else's alert", other.s === 404, String(other.s));
const badLink = await call("POST", "/price-alerts/cancel", { id: guest.j.data.id, t: "x".repeat(32) });
ok("stop link with a wrong token refused", badLink.s === 400);
console.log(JSON.stringify({ guestId: guest.j.data.id, customerAlert: fake.j.data.id }));
console.log(`\n${pass} passed, ${fail} failed`);
