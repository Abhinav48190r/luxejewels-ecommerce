import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// How a product is sold (made to order / ready to ship / both): the form never undoes a sale, sold-out
// and quantity limits hold in the quote, bag and checkout, and the delivery date includes making time.
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i !== "" ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
let addr = (await call("GET", "/auth/addresses", null, TC)).j.data?.[0]?.id;
if (!addr) addr = (await call("POST", "/auth/addresses", { fullName: "Stock QA", phone: "+91 98765 43210", addressLine1: "12 MG Road", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" }, TC)).j.data.id;
const ship = (await call("GET", "/settings")).j.data?.shipping || { deliveryDaysMin: 3, deliveryDaysMax: 5 };

// ---- a cheap product of our own, copied from one in the shop
const base = (await call("GET", "/products?sort=price-asc&limit=1")).j.data[0];
const src = (await call("GET", `/admin/products/${base.id}`, null, TA)).j.data;
const spec0 = { ...src.pricingSpec, code: "", variants: {} };
const body = { name: `Ready Stock QA ${Date.now() % 100000}`, categoryId: src.categoryId, description: "", isActive: true, collectionIds: [], images: [{ url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", altText: "QA piece" }] };
let saved = null;
const save = async (sell, readyChanges) => {
  const pricingSpec = { ...(saved?.pricingSpec || spec0) };
  if (sell) pricingSpec.sell = sell; else delete pricingSpec.sell;
  const r = await call(saved ? "PUT" : "POST", saved ? `/admin/products/${saved.id}/spec` : "/admin/products/spec", { ...body, pricingSpec, readyChanges }, TA);
  if (r.s < 300) saved = r.j.data;
  return r;
};
const page = async () => (await call("GET", `/products/${saved.slug}`)).j.data;
const card = async () => (await call("GET", `/products?search=${encodeURIComponent(body.name)}`)).j.data.find((p) => p.id === saved.id)?.stock;
const stock = (key) => saved.formStock[key].stockQuantity;
const reload = async () => { saved = (await call("GET", `/admin/products/${saved.id}`, null, TA)).j.data; };
const emptyBag = () => call("DELETE", "/cart", null, TC);
const add = (selection, quantity = 1) => call("POST", "/cart/add", { productId: saved.id, quantity, selection }, TC);
const order = () => call("POST", "/orders", { shippingAddressId: addr, paymentMethod: "COD" }, TC);
const daysOf = (o) => Math.round((new Date(o.estimatedDelivery) - Date.now()) / 86400000);

let r = await save({ mode: "sometimes" });
ok("an unknown way of selling is refused", r.s === 400, r.j.message);
r = await save({ mode: "mto", makeDays: 500 });
ok("making time over the limit is refused", r.s === 400, r.j.message);

// ---- made to order, 7 days to make
r = await save({ mode: "mto", makeDays: 7 });
ok("made-to-order product saved", r.s === 201, r.j.message);
let p = await page();
const { selection, variantKey } = p.pricing.quote;
let d = p.pricing.quote.delivery;
ok("the product page says made to order, with making time in the date", d.state === "made-to-order" && d.maxDays === ship.deliveryDaysMax + 7 && d.minDays === ship.deliveryDaysMin + 7, JSON.stringify(d));
await emptyBag();
await add(selection, 2);
let bag = (await call("GET", "/cart", null, TC)).j.data;
ok("the bag shows the same date", bag.delivery?.maxDays === ship.deliveryDaysMax + 7 && bag.items[0].delivery.state === "made-to-order", JSON.stringify(bag.delivery));
r = await order();
ok("the order's date includes making time", r.s === 201 && daysOf(r.j.data) === ship.deliveryDaysMax + 7, r.s === 201 ? `${daysOf(r.j.data)} days` : r.j.message);
await call("POST", `/orders/${r.j.data?.id}/cancel`, null, TC);

// ---- ready to ship only, 2 pieces
r = await save({ mode: "ready", makeDays: "" }, { [variantKey]: 2 });
ok("switched to ready to ship with 2 pieces", r.s === 200 && stock(variantKey) === 2, stock(variantKey));
ok("sizes without pieces are 0, not made to order", Object.entries(saved.formStock).every(([k, v]) => k === variantKey || v.stockQuantity === 0));
p = await page();
d = p.pricing.quote.delivery;
ok("the page opens on the piece that is in stock", p.pricing.quote.variantKey === variantKey && d.state === "ready" && d.left === 2 && d.maxDays === ship.deliveryDaysMax, JSON.stringify(d));
ok("sold-out choices are listed", p.pricing.soldOut.length === Object.keys(saved.formStock).length - 1 && !p.pricing.soldOut.includes(variantKey), p.pricing.soldOut.length);
ok("the listing card says ready to ship", (await card()) === "ready");
await emptyBag();
r = await add(selection, 3);
ok("3 of 2 can't go in the bag", r.s === 409 && /Only 2 left/.test(r.j.message), r.j.message);
await add(selection, 2);
bag = (await call("GET", "/cart", null, TC)).j.data;
r = await call("PUT", `/cart/${bag.items[0].id}`, { quantity: 3 }, TC);
ok("nor by raising the quantity in the bag", r.s === 409, `${r.s} ${r.j.message}`);
r = await call("POST", "/cart/guest-quote", { items: [{ key: "a", productId: saved.id, quantity: 3, selection }] });
ok("a guest bag is told how many are left", r.j.data?.items?.[0]?.available === false && /Only 2 left/.test(r.j.data.items[0].problem), r.j.data?.items?.[0]?.problem ?? r.s);
r = await order();
ok("order for both pieces placed, date without making time", r.s === 201 && daysOf(r.j.data) === ship.deliveryDaysMax, r.s === 201 ? `${daysOf(r.j.data)} days` : r.j.message);
const readyOrder = r.j.data;
await add(selection).then((x) => ok("sold out: can't be added any more", x.s === 409 && /sold out/i.test(x.j.message), x.j.message));
r = await call("POST", "/pricing/quote", { productId: saved.id, selection });
ok("the live quote says sold out", r.j.data?.delivery?.state === "out" && r.j.data.delivery.maxDays === null);
ok("the listing card says out of stock", (await card()) === "out");

// ---- saving the form after a sale: the bug this replaces put sold pieces back
r = await save(saved.pricingSpec.sell); // a form opened before the sale, saved after it
ok("saving the product doesn't bring sold pieces back", r.s === 200 && stock(variantKey) === 0, stock(variantKey));
r = await save(null);
ok("nor does an older spec without a selling mode", r.s === 200 && stock(variantKey) === 0, stock(variantKey));
r = await save({ mode: "ready" }, { [variantKey]: 1 });
ok("adding one piece adds one", stock(variantKey) === 1, stock(variantKey));
r = await save({ mode: "ready" }, { [variantKey]: -5 });
ok("stock never goes below 0", stock(variantKey) === 0, stock(variantKey));
r = await save({ mode: "ready" }, { [variantKey]: 1.5 });
ok("half a piece is refused", r.s === 400, r.j.message);
await call("POST", `/orders/${readyOrder.id}/cancel`, null, TC);
await reload();
ok("a cancel gives both pieces back", stock(variantKey) === 2, stock(variantKey));

// ---- both: ready first, then made to order
r = await save({ mode: "both", makeDays: 10 });
ok("switching to both keeps the pieces", stock(variantKey) === 2 && saved.formStock[variantKey].madeToOrder === true);
const other = Object.keys(saved.formStock).find((k) => k !== variantKey);
await save({ mode: "both", makeDays: 10 }, { [variantKey]: -2, [other]: 1 });
p = await page();
ok("the page opens on the ready piece, not the usual one", p.pricing.quote.variantKey === other && p.pricing.quote.delivery.state === "ready", p.pricing.quote.variantKey);
await save({ mode: "both", makeDays: 10 }, { [variantKey]: 2, [other]: -1 });
await emptyBag();
await add(selection, 3);
bag = (await call("GET", "/cart", null, TC)).j.data;
ok("3 with 2 ready: the whole line is made to order", bag.items[0]?.available && bag.items[0].delivery.state === "made-to-order" && bag.items[0].delivery.left === 2, JSON.stringify(bag.items[0]?.delivery));
await emptyBag();
await add(selection, 2);
r = await order();
const first = r.j.data;
ok("ready pieces go first", r.s === 201 && daysOf(first) === ship.deliveryDaysMax);
await reload();
ok("and are counted down", stock(variantKey) === 0);
ok("the card then says made to order", (await card()) === "made-to-order");
await add(selection);
r = await order();
const second = r.j.data;
ok("the next order is made to order, on its own later date", r.s === 201 && daysOf(second) === ship.deliveryDaysMax + 10, r.s === 201 ? `${daysOf(second)} days` : r.j.message);
await call("POST", `/orders/${second?.id}/cancel`, null, TC);
await reload();
ok("cancelling a made-to-order piece adds no stock", stock(variantKey) === 0, stock(variantKey));
await call("POST", `/orders/${first.id}/cancel`, null, TC);
const inv = (await call("GET", `/admin/inventory?search=${encodeURIComponent(body.name)}&filter=out&limit=100`, null, TA)).j;
ok("Inventory doesn't list these as out of stock", inv.data?.length === 0, inv.data?.length);

// ---- back to made to order
r = await save({ mode: "mto", makeDays: 7 });
ok("back to made to order clears the count", saved.formStock[variantKey].stockQuantity >= 9999 && saved.formStock[variantKey].madeToOrder === false);

await emptyBag();
r = await call("DELETE", `/admin/products/${saved.id}`, null, TA);
ok("cleaned up", r.s === 200, r.s);
