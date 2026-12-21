import { API, ADMIN } from "../config.mjs";
// Saving the Master Panel: a rename reaches the products and sets that use the name, and a save that
// takes something away from them is refused until it is confirmed. Everything is put back at the end.
const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i !== "" ? "  — " + i : ""}`);
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;

const load = async () => (await call("GET", "/pricing/admin/master", null, TA)).j.data;
const save = (data, version, confirm) => call("PUT", "/pricing/admin/master", { data, version, confirm }, TA);
const quote = async (id) => (await call("POST", "/pricing/quote", { productId: id }, TA)).j.data?.total;
const product = async (id) => (await call("GET", `/admin/products/${id}`, null, TA)).j.data;

const before = await load();
const copy = () => structuredClone(before.data);
// a product with stones, and the setting style of its first stone
const list = (await call("GET", "/products?limit=50")).j.data;
let piece = null;
for (const p of list) { const f = await product(p.id); const g = f.pricingSpec?.stones; if (g?.has && g.groups?.[0]?.setting) { piece = f; break; } }
ok("a product with set stones was found", !!piece, piece?.name);
const style = piece.pricingSpec.stones.groups[0].setting, price = await quote(piece.id);

// ---- rename
let M = copy();
const at = M.stones.settings.findIndex((s) => s.name === style);
M.stones.settings[at] = { ...M.stones.settings[at], name: "QA renamed style", was: style };
for (const c of M.cats) for (const p of c.positions || []) if (p.setting === style) p.setting = "QA renamed style";
let r = await save(M, before.version);
ok("a rename saves without asking", r.s === 200 && r.j.data.updated > 0, `${r.j.message}, ${r.j.data?.updated} updated`);
const renamed = await product(piece.id), saved = await load();
ok("the product now uses the new name", renamed.pricingSpec.stones.groups[0].setting === "QA renamed style");
ok("its price is the same to the paisa", (await quote(piece.id)) === price, `₹${price}`);
ok("the rename mark is not stored", !JSON.stringify(saved.data).includes('"was"'));

// ---- a name used twice
M = structuredClone(saved.data);
M.stones.settings.push({ ...M.stones.settings[at] });
r = await save(M, saved.version);
ok("two entries with one name are refused", r.s === 400, r.j.message);

// ---- a delete that products still need
M = structuredClone(saved.data);
M.stones.settings.splice(at, 1);
r = await save(M, saved.version);
const hit = r.j.errors?.find((x) => x.name === piece.name);
ok("deleting a style in use is held back, naming the product", r.s === 409 && hit?.gone.some((g) => g.includes("QA renamed style")), JSON.stringify(hit));
ok("nothing was saved", (await load()).version === saved.version);
r = await save(M, saved.version - 1);
ok("an old copy is refused as changed by someone else", r.s === 409 && !r.j.errors?.length, r.j.message);
r = await save(M, saved.version, true);
ok("it saves once confirmed", r.s === 200, r.j.message);

// ---- an unused entry goes without a question
let now = await load();
M = structuredClone(now.data);
M.stones.settings.push({ name: "QA unused", per: "stone", desc: "", bands: [{ to: 99, charge: 0, cost: 0 }] });
await save(M, now.version);
now = await load();
M = structuredClone(now.data);
M.stones.settings = M.stones.settings.filter((s) => s.name !== "QA unused");
r = await save(M, now.version);
ok("deleting an unused style asks nothing", r.s === 200, r.j.message);

// ---- put everything back
now = await load();
M = copy();
M.stones.settings[at].name = "QA renamed style"; // the products carry this name now
await save(M, now.version, true);
now = await load();
M = copy();
M.stones.settings[at] = { ...M.stones.settings[at], was: "QA renamed style" };
r = await save(M, now.version);
ok("renamed back, product and price as before", r.s === 200 && (await product(piece.id)).pricingSpec.stones.groups[0].setting === style && (await quote(piece.id)) === price);
