import { API, HEALTH, ADMIN } from "../config.mjs";
// M3 batch 4: status rules (no jump to delivered, courier + AWB to ship), GST invoices issued once with
// consecutive numbers and the seller details of that day, ownership, order mails, customer detail.
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await sleep(1000); }

const stamp = Date.now();
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const customer = async (tag) => {
  const email = `${tag}.${stamp}@example.com`;
  await call("POST", "/auth/register", { name: `Order <b>${tag}</b>`, email, password: "Orders12345!" });
  return { email, t: (await call("POST", "/auth/login", { email, password: "Orders12345!" })).j.data.token };
};
const me = await customer("inv");
const other = await customer("oth");
const addr = (await call("POST", "/auth/addresses", { fullName: "Invoice QA", phone: "+91 98765 43210", addressLine1: "12 MG Road", city: "Panaji", state: "Goa", postalCode: "403001", country: "India" }, me.t)).j.data.id;
const cheap = (await call("GET", "/products?sort=price-asc&limit=1")).j.data[0];
const d = (await call("GET", `/products/${cheap.slug}`)).j.data;
const order = async () => {
  await call("POST", "/cart/add", { productId: d.id, quantity: 1, selection: d.pricing.quote.selection }, me.t);
  return (await call("POST", "/orders", { shippingAddressId: addr, paymentMethod: "COD" }, me.t)).j.data;
};
const status = (id, body) => call("PUT", `/admin/orders/${id}/status`, body, TA);
const invoice = (id, t = me.t) => call("GET", `/orders/${id}/invoice`, null, t);
const AWB = { trackingNumber: "BD123456789IN", trackingCompany: "BlueDart" };
const mails = async (kind) => ((await call("GET", `/admin/emails?kind=order-${kind}&limit=50`, null, TA)).j.data || []).filter((m) => m.to === me.email);
const waitMail = async (kind, no) => {
  for (let i = 0; i < 60; i++) { const m = (await mails(kind)).find((x) => x.subject.includes(no)); if (m) return m; await sleep(500); }
  return null;
};

// ---- status rules and the summary before an invoice exists
const a = await order();
let r = await invoice(a.id);
ok("before packing: an order summary, no invoice number", r.s === 200 && r.j.data.invoice === null && r.j.data.document.total === Number(a.total));
r = await status(a.id, { status: "DELIVERED" });
ok("can't jump to delivered", r.s === 400, r.j.message);
r = await status(a.id, { status: "SHIPPED", trackingNumber: "X1" });
ok("shipping needs a courier", r.s === 400 && /courier/i.test(r.j.message), r.j.message);
r = await status(a.id, { status: "SHIPPED", trackingCompany: "BlueDart" });
ok("shipping needs a tracking number", r.s === 400 && /tracking/i.test(r.j.message), r.j.message);
ok("a refused change issues no invoice", (await invoice(a.id)).j.data.invoice === null);

// ---- invoices: consecutive even when packed at the same moment
const b = await order();
const c = await order();
await Promise.all([a, b, c].map((o) => status(o.id, { status: "PACKED" })));
const inv = await Promise.all([a, b, c].map(async (o) => (await invoice(o.id)).j.data));
const seqs = inv.map((x) => Number(x.invoice?.number.split("/")[2])).sort((x, y) => x - y);
ok("packing issues the invoice, LJ/yy-yy/nnnnnn", inv.every((x) => /^LJ\/\d\d-\d\d\/\d{6}$/.test(x.invoice?.number || "")), inv.map((x) => x.invoice?.number).join(" "));
ok("three packed at once get three consecutive numbers", seqs[1] === seqs[0] + 1 && seqs[2] === seqs[1] + 1, seqs.join(","));
const doc = inv[0].document;
ok("taxable + GST + shipping + round-off = total", Math.abs(doc.taxable + doc.gst.total + doc.shipping + doc.roundOff - doc.total) < 0.005);
ok("another state is charged IGST only", doc.placeOfSupply === "Goa" && doc.gst.igst > 0 && doc.gst.cgst === 0, JSON.stringify(doc.gst));
ok("HSN 7113, amount in words", doc.lines.every((l) => l.hsn === "7113") && /Rupees.*Only$/.test(doc.inWords), doc.inWords);

const store = (await call("GET", "/admin/settings", null, TA)).j.data.store;
await call("PUT", "/admin/settings/store", { ...store, gstin: "29ABCDE1234F1Z5", address: "New address" }, TA);
r = await invoice(a.id);
ok("changing the store's GSTIN leaves an issued invoice as it was", r.j.data.document.seller.gstin === store.gstin && r.j.data.document.seller.address === store.address);
await call("PUT", "/admin/settings/store", store, TA);
ok("the number doesn't change when it is opened again", r.j.data.invoice.number === inv[0].invoice.number);

// ---- ownership
ok("another customer's invoice is a 404", (await invoice(a.id, other.t)).s === 404);
ok("another customer's order is a 404", (await call("GET", `/orders/${a.id}`, null, other.t)).s === 404);
ok("no sign-in, no invoice", (await invoice(a.id, null)).s === 401);
ok("customers can't use the staff invoice route", (await call("GET", `/admin/orders/${a.id}/invoice`, null, me.t)).s === 403);
ok("staff can open it", (await call("GET", `/admin/orders/${a.id}/invoice`, null, TA)).j.data?.invoice?.number === inv[0].invoice.number);

// ---- cancel a packed order; ship and cancel at the same moment
r = await call("POST", `/admin/orders/${b.id}/cancel`, null, TA);
const bi = (await invoice(b.id)).j.data;
ok("a packed order that is cancelled keeps its number, marked cancelled", r.s === 200 && bi.invoice.number === inv[1].invoice.number && !!bi.invoice.cancelledAt);
const [ship, cancel] = await Promise.all([status(c.id, { status: "SHIPPED", ...AWB }), call("POST", `/admin/orders/${c.id}/cancel`, null, TA)]);
const after = (await call("GET", `/admin/orders/${c.id}`, null, TA)).j.data;
ok("ship and cancel at once: only one happens", [ship.s, cancel.s].filter((s) => s === 200).length === 1 && after.status === (ship.s === 200 ? "SHIPPED" : "CANCELLED"), `${ship.s}/${cancel.s} ${after.status}`);

// ---- ship, deliver, mails
r = await status(a.id, { status: "SHIPPED", ...AWB });
ok("ships with courier and tracking number", r.s === 200);
r = await status(a.id, { trackingNumber: "" });
ok("a shipped order can't lose its tracking number", r.s === 400, r.j.message);
r = await status(a.id, { status: "DELIVERED" });
ok("then delivered; cash on delivery is paid", r.s === 200 && r.j.data.paymentStatus === "PAID");
const [placed, shipped, delivered, cancelled] = await Promise.all([waitMail("placed", a.orderNumber), waitMail("shipped", a.orderNumber), waitMail("delivered", a.orderNumber), waitMail("cancelled", b.orderNumber)]);
ok("mails: placed, shipped, delivered, cancelled", !!placed && !!shipped && !!delivered && !!cancelled, [placed, shipped, delivered, cancelled].map((m) => m?.subject).join(" | "));
const html = placed ? (await call("GET", `/admin/emails/${placed.id}`, null, TA)).j.data.html : "";
ok("the mail links the order and escapes the name", html.includes(`/account/orders/${a.id}`) && html.includes("&lt;b&gt;inv") && !html.includes("<b>inv"));
const shipHtml = shipped ? (await call("GET", `/admin/emails/${shipped.id}`, null, TA)).j.data.html : "";
ok("the shipped mail has the courier and tracking number", shipHtml.includes("BlueDart") && shipHtml.includes("BD123456789IN"));
ok("one mail per step", (await mails("placed")).filter((m) => m.subject.includes(a.orderNumber)).length === 1 && (await mails("shipped")).filter((m) => m.subject.includes(a.orderNumber)).length === 1);

// ---- customer detail
const row = (await call("GET", `/admin/customers?search=${encodeURIComponent(me.email)}`, null, TA)).j.data[0];
r = await call("GET", `/admin/customers/${row.id}`, null, TA);
const cd = r.j.data;
ok("customer detail: orders, addresses, total paid", r.s === 200 && cd.stats.orders === 3 && cd.orders.length === 3 && cd.addresses.length === 1 && Math.abs(cd.stats.spent - Number(a.total)) < 0.01, JSON.stringify(cd?.stats));
ok("no password or token fields in it", !/password|token|secret/i.test(JSON.stringify(cd)));
ok("customers can't read it", (await call("GET", `/admin/customers/${row.id}`, null, me.t)).s === 403);
const staff = (await call("GET", "/auth/me", null, TA)).j.data;
ok("a staff account isn't shown as a customer", (await call("GET", `/admin/customers/${staff?.id || staff?.user?.id || "none"}`, null, TA)).s === 404);
