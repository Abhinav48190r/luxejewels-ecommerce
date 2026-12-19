import { API, HEALTH, ADMIN } from "../config.mjs";
// M3 batch 3: bag quantity 1–10, every bag change answers with the priced bag, guest bag merged in
// one call, address book (max 10, checks on partial edits, default moves on delete), PAN or Form 60
// above ₹2,00,000 (never echoed back), gift "show prices" choice stored.
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let j = {};
  try { j = JSON.parse(text); } catch { /* empty */ }
  return { s: r.status, j, text };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

const stamp = Date.now();
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
// a fresh customer, so the address book starts empty
const email = `bag.${stamp}@example.com`;
await call("POST", "/auth/register", { name: "Bag Tester", email, password: "BagTest12345!" });
const T = (await call("POST", "/auth/login", { email, password: "BagTest12345!" })).j.data.token;

const cheap = (await call("GET", "/products?sort=price-asc&limit=1")).j.data[0];
const cd = (await call("GET", `/products/${cheap.slug}`)).j.data;
const sel = cd.pricing.quote.selection;
const kit = (await call("GET", "/kits?limit=1")).j.data[0];
const kd = (await call("GET", `/kits/${kit.slug}`)).j.data;

// ---- quantity and priced answers
let r = await call("POST", "/cart/add", { productId: cd.id, quantity: 11, selection: sel }, T);
ok("adding 11 of one piece is refused", r.s === 400, r.j.message);
r = await call("POST", "/cart/add", { productId: cd.id, quantity: 8, selection: sel }, T);
ok("add answers with the whole priced bag", r.s === 201 && Array.isArray(r.j.data?.items) && r.j.data.totals?.finalTotal > 0);
r = await call("POST", "/cart/add", { productId: cd.id, quantity: 5, selection: sel }, T);
ok("the same piece again stops at 10", r.j.data?.items?.[0]?.quantity === 10, String(r.j.data?.items?.[0]?.quantity));
const line = r.j.data.items[0];
r = await call("PUT", `/cart/${line.id}`, { quantity: 11 }, T);
ok("setting 11 is refused", r.s === 400);
r = await call("PUT", `/cart/${line.id}`, { quantity: 2 }, T);
ok("update answers with the priced bag", r.s === 200 && r.j.data?.items?.[0]?.quantity === 2 && r.j.data.totals?.finalTotal > 0);
r = await call("DELETE", `/cart/${line.id}`, null, T);
ok("remove answers with the (now empty) bag", r.s === 200 && r.j.data?.items?.length === 0);

// ---- guest bag merged in one call
r = await call("POST", "/cart/merge", {
  items: [
    { key: "a", productId: cd.id, quantity: 3, selection: sel },
    { key: "b", kitId: kd.id, quantity: 1, selection: kd.pricing?.quote?.selection || {} },
    { key: "c", productId: "no-such-product", quantity: 1 },
    { key: "d", productId: cd.id, quantity: 1, selection: { ...sel, sz: "999" } },
  ],
}, T);
ok("merge adds what it can", r.s === 200 && r.j.meta?.added === 2 && r.j.data?.items?.length === 2, JSON.stringify(r.j.meta));
ok("and says why the rest was left out", r.j.meta?.failed?.length === 2 && r.j.meta.failed.every((f) => ["c", "d"].includes(f.key) && f.reason), JSON.stringify(r.j.meta?.failed));
r = await call("POST", "/cart/merge", { items: "nope" }, T);
ok("merge refuses a non-list", r.s === 400);
await call("DELETE", "/cart", null, T);

// ---- address book
const ADDR = { fullName: "Bag Tester", phone: "+91 98765 43210", addressLine1: "1 MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" };
const ids = [];
for (let i = 0; i < 10; i++) {
  const a = await call("POST", "/auth/addresses", { ...ADDR, addressLine1: `${i + 1} MG Road` }, T);
  if (a.j.data?.id) ids.push(a.j.data.id);
}
ok("ten addresses can be saved", ids.length === 10);
r = await call("POST", "/auth/addresses", { ...ADDR, addressLine1: "11 MG Road" }, T);
ok("an eleventh is refused", r.s === 400 && /up to 10/.test(r.j.message), r.j.message);
r = await call("PUT", `/auth/addresses/${ids[1]}`, { postalCode: "12" }, T);
ok("a partial edit still checks the PIN code", r.s === 400, r.j.errors?.[0]?.message || r.j.message);
r = await call("PUT", `/auth/addresses/${ids[1]}`, { phone: "12345" }, T);
ok("and the mobile number", r.s === 400);
r = await call("PUT", `/auth/addresses/${ids[1]}`, { city: "Mumbai" }, T);
ok("a valid partial edit saves", r.s === 200 && r.j.data?.city === "Mumbai");
let list = (await call("GET", "/auth/addresses", null, T)).j.data;
const def = list.find((a) => a.isDefault);
r = await call("DELETE", `/auth/addresses/${def.id}`, null, T);
list = (await call("GET", "/auth/addresses", null, T)).j.data;
ok("deleting the default makes another the default", r.s === 200 && list.length === 9 && list.filter((a) => a.isDefault).length === 1, String(list.filter((a) => a.isDefault).length));
const A = list.find((a) => a.isDefault).id;

// ---- PAN above ₹2,00,000
const dear = (await call("GET", "/products?sort=price-desc&limit=1")).j.data[0];
const dd = (await call("GET", `/products/${dear.slug}`)).j.data;
const unit = Number(dd.pricing.quote.total);
const qty = Math.min(10, Math.ceil(200001 / unit));
const fillBig = async () => {
  await call("DELETE", "/cart", null, T);
  return (await call("POST", "/cart/add", { productId: dd.id, quantity: qty, selection: dd.pricing.quote.selection }, T)).j.data;
};
const big = await fillBig();
ok("a bag above ₹2 lakh for the PAN checks", big.totals.finalTotal > 200000, String(big.totals.finalTotal));
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "RAZORPAY" }, T);
ok("no PAN → PAN_REQUIRED", r.s === 400 && r.j.code === "PAN_REQUIRED", r.j.message);
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "RAZORPAY", pan: { number: "ABCD1234", name: "Bag Tester" } }, T);
ok("a malformed PAN is refused and named", r.s === 400 && r.j.errors?.some((e) => e.field === "pan.number"), JSON.stringify(r.j.errors));
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "COD", pan: { number: "ABCDE1234F", name: "Bag Tester" } }, T);
ok("cash on delivery is refused above the cash limit", r.s === 400, r.j.message);
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "RAZORPAY", pan: { number: "abcde1234f", name: "Bag Tester" } }, T);
const panOrder = r.j.data;
ok("a valid PAN places the order", r.s === 201, r.j.message);
ok("the PAN is not in the order answer", !/ABCDE1234F/i.test(r.text) && !/"encrypted"/.test(r.text));
const mine = await call("GET", `/orders/${panOrder.id}`, null, T);
ok("nor in the customer's order page", mine.s === 200 && !/ABCDE1234F|1234F/i.test(mine.text));
const adm = await call("GET", `/admin/orders/${panOrder.id}`, null, TA);
ok("staff see only the last 4 characters", adm.j.data?.pan?.masked === "XXXXXX234F" && adm.j.data.pan.name === "Bag Tester" && !/ABCDE1234F|"encrypted"/.test(adm.text), JSON.stringify(adm.j.data?.pan));
const list2 = await call("GET", "/admin/orders?limit=5", null, TA);
ok("the order list carries no PAN", !/ABCDE1234F|"encrypted"/.test(list2.text));

await fillBig();
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "RAZORPAY", pan: { form60: true } }, T);
const f60 = r.j.data;
ok("Form 60 instead of a PAN is accepted", r.s === 201);
ok("staff see that Form 60 is to be collected", (await call("GET", `/admin/orders/${f60.id}`, null, TA)).j.data?.pan?.form60 === true);

// ---- a small order keeps no PAN; gift "show prices" is stored
await call("DELETE", "/cart", null, T);
await call("POST", "/cart/add", { productId: cd.id, quantity: 1, selection: sel }, T);
r = await call("POST", "/orders", { shippingAddressId: A, paymentMethod: "COD", pan: { number: "ABCDE1234F", name: "Bag Tester" }, gift: { wrap: true, message: "Happy birthday", hidePrices: false } }, T);
const small = r.j.data;
ok("small order placed", r.s === 201, r.j.message);
const sd = (await call("GET", `/admin/orders/${small.id}`, null, TA)).j.data;
ok("a PAN sent with a small order is not kept", sd?.pan === null);
ok("gift with prices shown is stored", sd?.isGift === true && sd.giftHidePrices === false && sd.giftMessage === "Happy birthday");

// tidy up
for (const o of [panOrder, f60, small]) if (o?.id) await call("POST", `/orders/${o.id}/cancel`, null, T);
await call("DELETE", "/cart", null, T);
