import { API, HEALTH, ADMIN, CUSTOMER } from "../config.mjs";
// Footer newsletter (sign-up, welcome mail, unsubscribe link, admin list + CSV) and the
// grievance officer settings shown in the footer (D-2.03).
const B = API;
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let j = {};
  try { j = JSON.parse(text); } catch { /* CSV */ }
  return { s: r.status, j, text, type: r.headers.get("content-type") || "" };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 30; i++) { try { if ((await fetch(HEALTH)).ok) break; } catch {} await sleep(1000); }

const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data.token;
const T = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j.data.token;
const stamp = Date.now();
const email = `news.${stamp}@example.com`;

// ---- sign-up
let r = await call("POST", "/newsletter", { email: "not-an-email" });
ok("bad email refused", r.s === 400, r.j.message);
r = await call("POST", "/newsletter", { email: `  ${email.toUpperCase()}  ` });
ok("sign-up accepted", r.s === 201, r.j.message);
const firstMessage = r.j.message;
r = await call("POST", "/newsletter", { email });
ok("second sign-up gives the same answer (no way to tell who subscribes)", r.s === 201 && r.j.message === firstMessage);

// ---- admin list
r = await call("GET", `/admin/newsletter?search=${encodeURIComponent(email)}`, null, TA);
const row = r.j.data?.[0];
ok("admin sees the sign-up once, email stored in lower case", r.s === 200 && r.j.data.length === 1 && row.email === email && !row.unsubscribedAt, JSON.stringify(row));
ok("admin list has counts", typeof r.j.meta?.stats?.active === "number" && r.j.meta.stats.active >= 1);
r = await call("GET", "/admin/newsletter", null, T);
ok("customers can't read the list", r.s === 403, String(r.s));

// ---- welcome mail carries a working unsubscribe link
let mail = null;
for (let i = 0; i < 20 && !mail; i++) {
  const list = (await call("GET", "/admin/emails?kind=newsletter-welcome&limit=20", null, TA)).j.data || [];
  mail = list.find((m) => m.to === email);
  if (!mail) await sleep(500);
}
ok("welcome mail sent", !!mail, mail?.subject);
const html = mail ? (await call("GET", `/admin/emails/${mail.id}`, null, TA)).j.data?.html || "" : "";
const m = html.match(/newsletter\/unsubscribe\?id=([a-z0-9]+)&(?:amp;)?t=([a-f0-9]{32})/i);
ok("welcome mail has an unsubscribe link", !!m);
const [, id, t] = m || [];
const mails = ((await call("GET", "/admin/emails?kind=newsletter-welcome&limit=50", null, TA)).j.data || []).filter((x) => x.to === email);
ok("only one welcome mail for two sign-ups", mails.length === 1, String(mails.length));

r = await call("POST", "/newsletter/unsubscribe", { id, t: "0".repeat(32) });
ok("forged unsubscribe token refused", r.s === 400, r.j.message);
r = await call("POST", "/newsletter/unsubscribe", { id, t });
ok("unsubscribe link works", r.s === 200 && r.j.data?.email === email, r.j.message);
r = await call("POST", "/newsletter/unsubscribe", { id, t });
ok("using the link twice is fine", r.s === 200);
r = await call("GET", `/admin/newsletter?status=unsubscribed&search=${encodeURIComponent(email)}`, null, TA);
ok("admin sees the unsubscribe", r.j.data?.length === 1 && !!r.j.data[0].unsubscribedAt);
r = await call("POST", "/newsletter", { email });
const back = (await call("GET", `/admin/newsletter?status=active&search=${encodeURIComponent(email)}`, null, TA)).j.data || [];
ok("signing up again re-subscribes", r.s === 201 && back.length === 1);

// ---- CSV export
const evil = `=hyperlink.${stamp}@example.com`;
await call("POST", "/newsletter", { email: evil });
r = await call("GET", `/admin/newsletter/export?search=${encodeURIComponent(String(stamp))}`, null, TA);
const lines = r.text.trim().split("\n");
ok("CSV export", r.s === 200 && /text\/csv/.test(r.type) && lines[0] === "email,status,source,subscribed_at,unsubscribed_at" && lines.length === 3, `${lines.length} lines`);
ok("CSV defuses spreadsheet formulas", lines.some((l) => l.startsWith(`'=hyperlink.${stamp}`)) && !lines.some((l) => l.startsWith("=")));
r = await call("GET", "/admin/newsletter/export", null, T);
ok("customers can't export", r.s === 403);

// ---- grievance officer settings
const before = (await call("GET", "/admin/settings", null, TA)).j.data.grievance;
ok("grievance officer has defaults", !!before?.name && !!before?.email, JSON.stringify(before));
r = await call("PUT", "/admin/settings/grievance", { name: "", email: "x@y.in" }, TA);
ok("officer name required", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/grievance", { name: "Test Officer", email: "bad" }, TA);
ok("officer email checked", r.s === 400, r.j.message);
r = await call("PUT", "/admin/settings/grievance", { name: "Test Officer", email: "grievance@example.com", phone: "+91 90000 00000" }, TA);
ok("officer saved", r.s === 200 && r.j.data.grievance.name === "Test Officer" && r.j.data.grievance.designation === "Grievance Officer");
const pub = (await call("GET", "/settings")).j.data;
ok("storefront sees the officer", pub.grievance?.name === "Test Officer" && pub.grievance.email === "grievance@example.com");
r = await call("PUT", "/admin/settings/grievance", { name: "Test", email: "a@b.in" }, T);
ok("customers can't change it", r.s === 403);
await call("PUT", "/admin/settings/grievance", before, TA);
