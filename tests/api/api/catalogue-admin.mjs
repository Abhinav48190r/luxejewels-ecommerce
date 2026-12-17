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

// cleanup
if (banner?.id) ok("cleanup: banner deleted", (await call("DELETE", `/banners/${banner.id}`, null, T)).s === 200);
if (col?.id) await call("DELETE", `/admin/collections/${col.id}`, null, T);
if (cat?.id) await call("DELETE", `/admin/categories/${cat.id}`, null, T);
console.log(`\n${pass} passed, ${fail} failed`);
