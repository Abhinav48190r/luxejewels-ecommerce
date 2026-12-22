// Catalogue admin input rules: only known fields are saved, bad input is a 400.
import { API, ADMIN } from "../config.mjs";

const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${n}${i ? "  — " + i : ""}`); };
const T = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const stamp = Date.now().toString(36);

// categories
let r = await call("POST", "/admin/categories", { name: `QA Cat ${stamp}`, slug: "hijack", id: "fixed-id", description: "x" }, T);
ok("category created", r.s === 201 || r.s === 200, r.j.message);
const cat = r.j.data;
ok("slug and id from the body are ignored", cat && cat.slug !== "hijack" && cat.id !== "fixed-id", cat?.slug);
r = await call("POST", "/admin/categories", { name: "x" }, T);
ok("too-short name is a 400", r.s === 400, r.j.message);
r = await call("POST", "/admin/categories", { name: `QA Cat2 ${stamp}`, parentId: "missing" }, T);
ok("unknown parent is a 400", r.s === 400, r.j.message);
r = await call("PUT", `/admin/categories/${cat.id}`, { parentId: cat.id }, T);
ok("category can't be its own parent", r.s === 400);
r = await call("PUT", `/admin/categories/${cat.id}`, { description: "updated", products: { connect: [] } }, T);
ok("update keeps only known fields", r.s === 200 && r.j.data?.description === "updated");
r = await call("PUT", "/admin/categories/does-not-exist", { description: "x" }, T);
ok("unknown category is a 404", r.s === 404);

// collections
r = await call("POST", "/admin/collections", { name: `QA Col ${stamp}`, image: "not a url" }, T);
ok("collection image must be a URL", r.s === 400, r.j.message);
r = await call("POST", "/admin/collections", { name: `QA Col ${stamp}` }, T);
ok("collection created", r.s === 201 || r.s === 200);
const col = r.j.data;

// banners
r = await call("POST", "/banners", { title: "QA", position: "SIDEBAR", image: "https://example.com/a.jpg" }, T);
ok("unknown banner position is a 400", r.s === 400, r.j.message);
r = await call("POST", "/banners", { title: "QA" }, T);
ok("banner without image is a 400", r.s === 400);
r = await call("POST", "/banners", { title: `QA ${stamp}`, image: "https://example.com/a.jpg", sortOrder: "7", isActive: false }, T);
ok("banner created with sortOrder as a number", (r.s === 201 || r.s === 200) && r.j.data?.sortOrder === 7, `${r.s}`);
const banner = r.j.data;
r = await call("GET", "/banners?position=NOPE");
ok("public banners with an unknown position return an empty list", r.s === 200 && Array.isArray(r.j.data) && r.j.data.length === 0, `${r.s}`);

// gallery images need alt text (products and sets)
const src = (await call("GET", "/products?limit=1")).j.data?.[0];
const ed = src && (await call("GET", `/products/admin/${src.id}`, null, T)).j.data;
const pbody = { name: `QA Alt ${stamp}`, categoryId: ed?.categoryId, description: "x", isActive: false, collectionIds: [], pricingSpec: { ...ed?.pricingSpec, code: `QA${stamp}`.toUpperCase() } };
const photo = (altText) => ({ url: "https://example.com/qa.jpg", ...(altText === undefined ? {} : { altText }) });
r = await call("POST", "/admin/products/spec", { ...pbody, images: [photo("Gold ring, front"), photo(undefined)] }, T);
ok("product image without alt text is a 400 that names the image", r.s === 400 && /^Image 2 needs alt text/.test(r.j.message || ""), `${r.s} ${r.j.message}`);
r = await call("POST", "/admin/products/spec", { ...pbody, images: [photo("  ")] }, T);
ok("blank alt text is a 400", r.s === 400, `${r.s}`);
r = await call("POST", "/admin/products/spec", { ...pbody, images: [photo("  Gold ring, front view "), photo("Gold ring, side view")] }, T);
ok("product with alt text saves", r.s === 201 || r.s === 200, `${r.s} ${r.j.message}`);
const altProduct = r.j.data;
const saved = altProduct && (await call("GET", `/products/admin/${altProduct.id}`, null, T)).j.data;
ok("alt text is stored trimmed, per image", saved?.images?.map((i) => i.altText).join("|") === "Gold ring, front view|Gold ring, side view", saved?.images?.map((i) => i.altText).join("|"));

// highlights and "For": what the form sets is what the shop filters by
{
  const spec = { ...altProduct?.pricingSpec, gender: ["Men", "Women"] };
  const id = altProduct?.id;
  const put = (extra) => call("PUT", `/admin/products/${id}/spec`, { ...pbody, pricingSpec: spec, images: [photo("Gold ring, front view")], isActive: true, ...extra }, T);
  r = await put({ isBestSeller: true, isNewArrival: false, shortDescription: "  One line  " });
  ok("flags and short description saved", r.j.data?.isBestSeller === true && r.j.data.isNewArrival === false && r.j.data.shortDescription === "One line", r.j.message);
  r = await put({});
  ok("a save without the flags leaves them alone", r.j.data?.isBestSeller === true);
  const found = async (g) => (await call("GET", `/products?gender=${g}&limit=100`)).j.data.some((p) => p.id === id);
  ok("a product for men and women shows under both", r.j.data?.isActive && (await found("Men")) && (await found("Women")) && !(await found("Kids")));
  const facet = (await call("GET", "/products/facets")).j.data?.genders?.find((g) => g.value === "Women")?.count;
  ok("the filter counts match its results", facet === (await call("GET", "/products?gender=Women&limit=100")).j.meta?.total, facet);
}
// duplicating: the form sends the copied spec with a blank code; the server picks a free one
const copies = [];
for (const n of [1, 2]) {
  r = await call("POST", "/admin/products/spec", { ...pbody, pricingSpec: { ...altProduct?.pricingSpec, code: "" }, isActive: false, images: [photo("Gold ring, front view")] }, T);
  if (r.j.data?.id) copies.push(r.j.data);
  ok(`copy ${n} saves as a draft with its own code and link`, r.s < 300 && r.j.data.isActive === false && r.j.data.slug !== altProduct.slug, `${r.s} ${r.j.data?.pricingSpec?.code} ${r.j.message}`);
}
ok("every copy has a different code", new Set([altProduct, ...copies].map((p) => p?.pricingSpec?.code)).size === 3);
r = await call("POST", "/admin/products/spec", { ...pbody, pricingSpec: { ...altProduct?.pricingSpec }, images: [photo("Gold ring")] }, T);
ok("a typed code that is taken is still refused", r.s === 409, `${r.s}`);

const ksrc = (await call("GET", "/kits?limit=1")).j.data?.[0];
const ked = ksrc && (await call("GET", `/kits/admin/${ksrc.id}`, null, T)).j.data;
const kbody = { name: `QA Alt Set ${stamp}`, kitType: ked?.kitType, categoryId: ked?.categoryId, setSpec: ked?.setSpec, isActive: false, collectionIds: [] };
r = await call("POST", "/kits/spec", { ...kbody, images: [photo(undefined)] }, T);
ok("set image without alt text is a 400", r.s === 400 && /^Image 1 needs alt text/.test(r.j.message || ""), `${r.s} ${r.j.message}`);
r = await call("POST", "/kits/spec", { ...kbody, images: [photo("Bridal set on a velvet stand")] }, T);
ok("set with alt text saves", r.s === 201 || r.s === 200, `${r.s} ${r.j.message}`);
const altSet = r.j.data;
{
  // the store category follows the set type, whatever the form sends
  const cats = (await call("GET", "/categories")).j.data || [];
  const bangles = cats.find((c) => c.slug === "bangles-kadas");
  r = await call("POST", "/kits/spec", { ...kbody, name: `QA Cat Set ${stamp}`, kitType: "BANGLE_SET", categoryId: cats.find((c) => c.slug === "rings")?.id, images: [] }, T);
  const catSet = r.j.data?.kit || r.j.data;
  ok("set store category follows the set type", !!bangles && catSet?.categoryId === bangles.id, `${r.s} ${catSet?.categoryId} want ${bangles?.id}`);
  if (catSet?.id) await call("DELETE", `/kits/${catSet.id}/permanent`, null, T);
}

// cleanup
if (altProduct?.id) await call("DELETE", `/admin/products/${altProduct.id}`, null, T);
for (const c of copies) await call("DELETE", `/admin/products/${c.id}`, null, T);
if (altSet?.id) await call("DELETE", `/kits/${altSet.id}/permanent`, null, T);
if (banner?.id) ok("cleanup: banner deleted", (await call("DELETE", `/banners/${banner.id}`, null, T)).s === 200);
if (col?.id) await call("DELETE", `/admin/collections/${col.id}`, null, T);
if (cat?.id) await call("DELETE", `/admin/categories/${cat.id}`, null, T);
console.log(`\n${pass} passed, ${fail} failed`);
