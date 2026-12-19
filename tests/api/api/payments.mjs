import crypto from "crypto";
import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// M3 batch 2: payment attempts, the Razorpay webhook (captured / failed / refunds), money that
// arrives after a cancel or twice, refund pending → partial → full, refund guards, order limits.
// Works with Razorpay test keys or without them (simulated); the API needs RAZORPAY_WEBHOOK_SECRET.
const WEBHOOK_SECRET = process.env.QA_WEBHOOK_SECRET || "qa-webhook-secret";
const call = async (m, u, body, t, headers = {}) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})), h: r.headers };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

let seq = 0;
const stamp = Date.now();
const hook = async (event, payload, { secret = WEBHOOK_SECRET, eventId } = {}) => {
  const body = JSON.stringify({ event, payload, created_at: Math.floor(Date.now() / 1000) });
  const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const r = await fetch(API + "/webhooks/razorpay", { method: "POST", headers: { "Content-Type": "application/json", "X-Razorpay-Signature": sig, "X-Razorpay-Event-Id": eventId || `evt_qa_${stamp}_${++seq}` }, body });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const captured = (orderId, payId, paise) => hook("payment.captured", { payment: { entity: { id: payId, order_id: orderId, amount: paise, status: "captured" } } });

const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const addr = async () => {
  const list = (await call("GET", "/auth/addresses", null, T)).j.data || [];
  if (list.length) return list[0].id;
  return (await call("POST", "/auth/addresses", { fullName: "Pay QA", phone: "+91 98765 43210", addressLine1: "12 MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" }, T)).j.data.id;
};
const A = await addr();
const cheapest = (await call("GET", "/products?sort=price-asc&limit=1")).j.data[0];
const detail = (await call("GET", `/products/${cheapest.slug}`)).j.data;
const newOrder = async () => {
  await call("DELETE", "/cart", null, T);
  await call("POST", "/cart/add", { productId: detail.id, quantity: 1, selection: detail.pricing.quote.selection }, T);
  return call("POST", "/orders", { shippingAddressId: A, paymentMethod: "RAZORPAY" }, T);
};
const orderOf = async (id) => (await call("GET", `/admin/orders/${id}`, null, TA)).j.data;
const paymentOf = async (id) => (await call("GET", `/admin/orders/${id}/payment`, null, TA)).j.data;

// ---- order limits are sent as headers
let r = await newOrder();
ok("order placed", r.s === 201, r.j.message);
ok("order creation carries rate-limit headers", Number(r.h.get("ratelimit-limit")) > 0, r.h.get("ratelimit-limit"));
const o1 = r.j.data;

// ---- webhook: signature and repeats
r = await hook("payment.captured", { payment: { entity: { id: "pay_x", order_id: "order_x" } } }, { secret: "wrong-secret" });
ok("webhook with a bad signature is refused", r.s === 400, r.j.message);
if (r.s === 503) console.log("FAIL  webhook secret not set on the API (start it with RAZORPAY_WEBHOOK_SECRET)");

// ---- two attempts; the first is paid later (by webhook)
const p1 = (await call("POST", "/payments/create", { orderId: o1.id }, T)).j.data;
const p2 = (await call("POST", "/payments/create", { orderId: o1.id }, T)).j.data;
const simulated = !!p1?.isSimulated;
ok("each Pay makes its own attempt", p1?.razorpayOrderId && p2?.razorpayOrderId && p1.razorpayOrderId !== p2.razorpayOrderId, simulated ? "simulated" : "Razorpay test mode");
let pay = await paymentOf(o1.id);
ok("both attempts are kept", pay?.attempts?.length === 2, String(pay?.attempts?.length));
r = await hook("payment.failed", { payment: { entity: { id: `pay_f_${stamp}`, order_id: p2.razorpayOrderId, error_description: "Card declined" } } });
pay = await paymentOf(o1.id);
ok("payment.failed marks that attempt failed", r.s === 200 && pay.attempts.find((a) => a.razorpayOrderId === p2.razorpayOrderId)?.status === "FAILED");
const payId1 = `pay_qa1_${stamp}`;
r = await captured(p1.razorpayOrderId, payId1, p1.amount);
ok("payment.captured on the older attempt pays the order", r.s === 200 && r.j.outcome === "paid", JSON.stringify(r.j));
let ord = await orderOf(o1.id);
ok("order is paid and confirmed", ord.paymentStatus === "PAID" && ord.status === "CONFIRMED");
const sameId = `evt_same_${stamp}`;
r = await hook("payment.captured", { payment: { entity: { id: payId1, order_id: p1.razorpayOrderId } } }, { eventId: sameId });
r = await hook("payment.captured", { payment: { entity: { id: payId1, order_id: p1.razorpayOrderId } } }, { eventId: sameId });
ok("a resent event is ignored", r.s === 200 && r.j.duplicate === true);
ok("the order has one payment history entry", ((await call("GET", `/orders/${o1.id}`, null, T)).j.data?.statusHistory || []).filter((h) => /Payment received/.test(h.note || "")).length === 1);

// ---- a second payment for the paid order goes back
r = await call("POST", "/payments/create", { orderId: o1.id }, T);
ok("a paid order can't start another payment", r.s === 400, r.j.message);
const p3 = await (async () => {
  // a stale checkout tab: an attempt that existed before the order was paid
  return p2;
})();
r = await captured(p3.razorpayOrderId, `pay_dup_${stamp}`, p3.amount);
ok("a second capture is reported as a duplicate", r.s === 200 && r.j.outcome === "duplicate", JSON.stringify(r.j));
pay = await paymentOf(o1.id);
const dupRefund = pay.refunds.find((x) => x.reason === "Duplicate payment");
ok("the duplicate is refunded (or the attempt to is recorded)", !!dupRefund && (simulated ? dupRefund.status === "PROCESSED" : ["PENDING", "PROCESSED", "FAILED"].includes(dupRefund.status)), dupRefund?.status);
ord = await orderOf(o1.id);
ok("the order itself stays paid", ord.paymentStatus === "PAID");

// ---- cancel a paid order → refund pending; refunds made outside the store
r = await call("POST", `/admin/orders/${o1.id}/cancel`, null, TA);
ord = await orderOf(o1.id);
ok("cancelling a paid order makes its refund pending", r.s === 200 && ord.status === "CANCELLED" && ord.paymentStatus === "REFUND_PENDING", ord.paymentStatus);
r = await call("POST", `/payments/refund/${o1.id}`, { amount: 99999999 }, TA);
ok("refund above what was paid is refused", r.s === 400, r.j.message);
r = await call("POST", `/payments/refund/${o1.id}`, { amount: -5 }, TA);
ok("a negative refund is refused", r.s === 400, r.j.message);
const total = Number(ord.total);
const half = Math.round(total * 50) / 100;

if (simulated) {
  const [a, b] = await Promise.all([
    call("POST", `/payments/refund/${o1.id}`, { amount: half }, TA),
    call("POST", `/payments/refund/${o1.id}`, { amount: total }, TA),
  ]);
  ok("two refunds at once never send more than was paid", [a.s, b.s].filter((s) => s === 200).length >= 1 && Number((await paymentOf(o1.id)).amountRefunded) <= total + 0.001, `${a.s}/${b.s}`);
  // whatever is left goes back with an empty amount
  if (Number((await paymentOf(o1.id)).amountRefunded) < total - 0.001) {
    r = await call("POST", `/payments/refund/${o1.id}`, {}, TA);
    ok("the rest is refunded with an empty amount", r.s === 200, r.j.message);
  }
} else {
  r = await call("POST", `/payments/refund/${o1.id}`, { amount: half }, TA);
  pay = await paymentOf(o1.id);
  ok("a refund Razorpay refuses is recorded as failed and the order still waits", r.s === 400 && pay.refunds.some((x) => x.status === "FAILED" && x.reason === "Order cancelled") && (await orderOf(o1.id)).paymentStatus === "REFUND_PENDING", r.j.message);
  // refunds done in the Razorpay dashboard arrive by webhook
  r = await hook("refund.processed", { refund: { entity: { id: `rfnd_dash1_${stamp}`, payment_id: payId1, amount: Math.round(half * 100), status: "processed" } } });
  ord = await orderOf(o1.id);
  ok("a partial refund made in Razorpay shows as partly refunded", r.s === 200 && ord.paymentStatus === "PARTIALLY_REFUNDED" && ord.status === "CANCELLED", ord.paymentStatus);
  r = await hook("refund.processed", { refund: { entity: { id: `rfnd_dash1_${stamp}`, payment_id: payId1, amount: Math.round(half * 100), status: "processed" } } });
  ok("the same refund reported twice counts once", Number((await paymentOf(o1.id)).amountRefunded) === half);
  r = await hook("refund.processed", { refund: { entity: { id: `rfnd_dash2_${stamp}`, payment_id: payId1, amount: Math.round((total - half) * 100), status: "processed" } } });
}
ord = await orderOf(o1.id);
pay = await paymentOf(o1.id);
ok("fully refunded: order and payment say refunded", ord.paymentStatus === "REFUNDED" && ord.status === "REFUNDED" && Math.abs(Number(pay.amountRefunded) - total) < 0.01, `${ord.paymentStatus} ${pay.amountRefunded}/${total}`);
r = await call("POST", `/payments/refund/${o1.id}`, {}, TA);
ok("nothing more can be refunded", r.s === 400 || r.s === 409, r.j.message);

// ---- the customer is told: confirmed once paid, and each refund of this order
const mailed = async (kind) => ((await call("GET", `/admin/emails?kind=order-${kind}&limit=50`, null, TA)).j.data || []).filter((m) => m.subject.includes(o1.orderNumber));
const refundsDone = pay.refunds.filter((x) => x.status === "PROCESSED").length;
for (let i = 0; i < 60 && (await mailed("refunded")).length < refundsDone; i++) await new Promise((x) => setTimeout(x, 500));
ok("an online order is confirmed by one mail, when it is paid", (await mailed("placed")).length === 1);
ok("one mail per processed refund", (await mailed("refunded")).length === refundsDone, String(refundsDone));

// ---- money that arrives after the customer cancelled
r = await newOrder();
const o2 = r.j.data;
const q1 = (await call("POST", "/payments/create", { orderId: o2.id }, T)).j.data;
r = await call("POST", `/orders/${o2.id}/cancel`, null, T);
ok("customer cancels before paying", r.s === 200);
r = await captured(q1.razorpayOrderId, `pay_late_${stamp}`, q1.amount);
ord = await orderOf(o2.id);
ok("a payment after the cancel is kept and waits for a refund", r.j.outcome === "after-cancel" && ord.status === "CANCELLED" && ord.paymentStatus === "REFUND_PENDING", ord.paymentStatus);
r = await call("POST", "/payments/verify", { orderId: o2.id, razorpay_order_id: q1.razorpayOrderId, razorpay_payment_id: `pay_late_${stamp}`, razorpay_signature: "x" }, T);
ok("the checkout page can't mark it paid", r.s === 400 || r.s === 409, r.j.message);

// ---- ownership: someone else's order looks missing
const email2 = `pay.${stamp}@example.com`;
await call("POST", "/auth/register", { name: "Other Payer", email: email2, password: "Payer12345!" });
const T2 = (await call("POST", "/auth/login", { email: email2, password: "Payer12345!" })).j.data?.token;
r = await call("POST", "/payments/create", { orderId: o2.id }, T2);
ok("another customer's order is 404 on payment create", r.s === 404, String(r.s));
r = await call("GET", `/payments/status/${o2.id}`, null, T2);
ok("and on payment status", r.s === 404, String(r.s));
r = await call("POST", "/payments/verify", { orderId: o2.id, razorpay_order_id: q1.razorpayOrderId }, T2);
ok("and on verify", r.s === 404, String(r.s));

// ---- cash on delivery can't reach ₹2 lakh
r = await call("PUT", "/admin/settings/payment", { razorpayEnabled: true, codEnabled: true, codMaxOrder: 250000 }, TA);
ok("COD limit of ₹2 lakh or more is refused", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/payment", { razorpayEnabled: true, codEnabled: true, codMaxOrder: 0 }, TA);
ok("COD limit of 0 (no limit) is refused", r.s === 400);
r = await call("PUT", "/admin/settings/payment", { razorpayEnabled: true, codEnabled: true, codMaxOrder: 50000 }, TA);
ok("a normal COD limit saves", r.s === 200 && r.j.data.payment.codMaxOrder === 50000);

await call("DELETE", "/cart", null, T);
