import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// Guest wishlist and merge on sign-in (D-2.18), reviews: rules, own review, edit and delete (D-2.19/2.20),
// and collections that hide archived or empty ones (D-2.17).
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {};
  try { j = await r.json(); } catch { /* empty */ }
  return { s: r.status, j, cache: r.headers.get("cache-control") || "" };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 1000)); }

const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const stamp = Date.now();

const products = (await call("GET", "/products?limit=20")).j.data;
const kits = (await call("GET", "/kits?limit=5")).j.data;
const [p1, p2, p3] = products;
const k1 = kits[0];

// ---- guest wishlist: ids kept in the browser become cards
let r = await call("POST", "/wishlist/guest", { productIds: [p2.id, p1.id, "no-such-id"], kitIds: [k1.id] });
ok("guest list needs no sign-in", r.s === 200, String(r.s));
ok("guest list keeps the order given and drops unknown ids", r.j.data?.map((i) => i.id).join() === [p2.id, p1.id, k1.id].join(), r.j.data?.map((i) => i.type).join());
ok("guest cards carry what a card needs", r.j.data?.[0]?.product?.slug === p2.slug && r.j.data?.[2]?.kit?.slug === k1.slug);
r = await call("POST", "/wishlist/guest", { productIds: "abc" });
ok("guest list refuses a non-list", r.s === 400, r.j.message);
r = await call("POST", "/wishlist/guest", { productIds: Array.from({ length: 51 }, (_, i) => `id${i}`) });
ok("guest list refuses more than 50 ids", r.s === 400, r.j.message);

// a hidden piece drops out of a guest's list
await call("PUT", `/admin/products/${p3.id}`, { isActive: false }, TA);
r = await call("POST", "/wishlist/guest", { productIds: [p3.id, p1.id] });
ok("hidden piece is left out of a guest's list", r.j.data?.length === 1 && r.j.data[0].id === p1.id, r.j.data?.map((i) => i.id).join());

// ---- merge on sign-in
r = await call("POST", "/wishlist/merge", { productIds: [p1.id] });
ok("merge needs sign-in", r.s === 401, String(r.s));
const before = (await call("GET", "/wishlist", null, T)).j.data;
const had = new Set(before.map((i) => i.product?.id || i.kit?.id));
await call("POST", "/wishlist/add", { productId: p1.id }, T); // already saved before merging
r = await call("POST", "/wishlist/merge", { productIds: [p1.id, p2.id, p3.id], kitIds: [k1.id] }, T);
const expectAdded = [p2.id, k1.id].filter((id) => !had.has(id)).length;
ok("merge adds new pieces only (saved and hidden ones skipped)", r.s === 200 && r.j.meta?.added === expectAdded && r.j.meta?.skipped === 4 - expectAdded, JSON.stringify(r.j.meta));
const ids = new Set(r.j.data?.map((i) => i.product?.id || i.kit?.id));
ok("account list now holds them, the hidden one does not", ids.has(p1.id) && ids.has(p2.id) && ids.has(k1.id) && !ids.has(p3.id));
r = await call("POST", "/wishlist/merge", { productIds: [p1.id, p2.id], kitIds: [k1.id] }, T);
ok("merging twice adds nothing", r.j.meta?.added === 0, JSON.stringify(r.j.meta));
// leave the customer's list as it was
for (const id of [p1.id, p2.id, k1.id]) if (!had.has(id)) await call("DELETE", `/wishlist/${id}`, null, T);
await call("PUT", `/admin/products/${p3.id}`, { isActive: true }, TA);

// ---- reviews
let target = null;
for (const p of products) {
  const g = await call("GET", `/reviews/product/${p.id}`, null, T);
  if (g.j.meta && g.j.meta.mine === null) { target = p; break; }
}
ok("found a piece the customer hasn't reviewed", !!target);
r = await call("GET", `/reviews/product/${target.id}`);
ok("guests get no own review", r.s === 200 && r.j.meta.mine === null && !/private/.test(r.cache));
r = await call("POST", `/reviews/product/${target.id}`, { rating: 3.5, comment: "Lovely shine and finish." }, T);
ok("half stars refused", r.s === 400, r.j.errors?.[0]?.message || r.j.message);
r = await call("POST", `/reviews/product/${target.id}`, { rating: 4, comment: "   short     " }, T);
ok("spaces don't count toward the 10 characters", r.s === 400, r.j.errors?.[0]?.message || r.j.message);
r = await call("POST", `/reviews/product/${target.id}`, { rating: 4, title: "  Pretty  ", comment: `  Lovely shine and finish ${stamp}  ` }, T);
const created = r.j.data;
ok("review posted, text trimmed", r.s === 201 && created.title === "Pretty" && created.comment === `Lovely shine and finish ${stamp}`, created?.comment);
r = await call("GET", `/reviews/product/${target.id}`, null, T);
ok("signed-in shopper gets their own review back", r.j.meta.mine?.id === created.id && r.j.meta.mine.rating === 4);
ok("own-review answer is private, not cached", /private/.test(r.cache) && /no-store/.test(r.cache), r.cache);
r = await call("GET", `/reviews/product/${target.id}`);
ok("other visitors don't see it as theirs", r.j.meta.mine === null);
r = await call("POST", `/reviews/product/${target.id}`, { rating: 5, comment: "A second review for the same piece." }, T);
ok("one review per piece", r.s === 409, r.j.message);
r = await call("PUT", `/reviews/${created.id}`, { rating: 5, title: "", comment: "Even better after a month of wear." }, T);
ok("own review edited, title cleared", r.s === 200 && r.j.data.rating === 5 && !r.j.data.title, JSON.stringify({ rating: r.j.data?.rating, title: r.j.data?.title }));
ok("still not a verified buyer (no paid or delivered order)", r.j.data?.verifiedPurchase === false);
r = await call("PUT", `/reviews/${created.id}`, { rating: 2.5 }, T);
ok("half stars refused on edit too", r.s === 400);
r = await call("DELETE", `/reviews/${created.id}`, null, T);
ok("own review deleted", r.s === 200);
r = await call("GET", `/reviews/product/${target.id}`, null, T);
ok("after deleting, the shopper can review again", r.j.meta.mine === null);

// ---- collections
r = await call("GET", "/collections");
ok("every listed collection has a live piece or set", r.s === 200 && r.j.data.every((c) => c._count.products + c._count.kits > 0), r.j.data.map((c) => `${c.slug}:${c._count.products}+${c._count.kits}`).join(" "));
const live = r.j.data[0];
r = await call("GET", `/collections/${live.slug}`);
ok("collection page answers with counts, not a product dump", r.s === 200 && r.j.data._count && !("products" in r.j.data), Object.keys(r.j.data || {}).join(","));
const listed = (await call("GET", `/products?collection=${live.slug}&limit=100`)).j.meta?.total;
const kitsListed = (await call("GET", `/kits?collection=${live.slug}&limit=100`)).j.meta?.total;
ok("counts match what the listings show", r.j.data._count.products === listed && r.j.data._count.kits === kitsListed, `${r.j.data._count.products}/${listed} ${r.j.data._count.kits}/${kitsListed}`);

const made = (await call("POST", "/admin/collections", { name: `Empty ${stamp}` }, TA)).j.data;
r = await call("GET", `/collections/${made.slug}`);
ok("an empty collection is a 404", r.s === 404, String(r.s));
ok("and it isn't listed", !(await call("GET", "/collections")).j.data.some((c) => c.id === made.id));
await call("DELETE", `/admin/collections/${made.id}`, null, TA);

const cat = (await call("POST", "/admin/categories", { name: `Archived ${stamp}` }, TA)).j.data;
r = await call("GET", `/categories/${cat.slug}`);
const liveCat = r.s;
await call("DELETE", `/admin/categories/${cat.id}`, null, TA);
r = await call("GET", `/categories/${cat.slug}`);
ok("an archived category is a 404", liveCat === 200 && r.s === 404, `${liveCat} then ${r.s}`);
