// Security test suite (black-box against the running API). Prints PASS/FAIL/WARN lines and writes sec.json.
import fs from "fs";
import crypto from "crypto";
import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
const B = API;
const OUT = (await import("os")).tmpdir();
const results = [];
const rec = (area, name, status, detail = "") => { results.push({ area, name, status, detail }); console.log(status.padEnd(4), `[${area}]`, name, detail ? "— " + detail : ""); };
const call = async (m, u, body, t, extra = {}) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}), ...extra }, body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined });
  const text = await r.text(); let j = {}; try { j = JSON.parse(text); } catch {}
  return { s: r.status, j, text, h: r.headers };
};
const login = async (email, password, admin = false) => (await call("POST", `/auth/${admin ? "admin/" : ""}login`, { email, password })).j.data?.token;

const TA = await login(ADMIN.email, ADMIN.password, true);
const TC = await login(CUSTOMER.email, CUSTOMER.password);
// a second, fresh customer for cross-account (IDOR) tests
const emailB = `qa.sec.${Date.now()}@example.com`;
const regB = await call("POST", "/auth/register", { name: "QA Sec B", email: emailB, password: "QaSecB@2026", role: "ADMIN", isActive: true });
const TB = regB.j.data?.token;

// ---------- 1. authentication required ----------
const needAuth = [["GET", "/cart"], ["GET", "/orders/my-orders"], ["GET", "/auth/me"], ["GET", "/auth/addresses"], ["GET", "/wishlist"], ["POST", "/orders"], ["POST", "/payments/create"], ["GET", "/admin/dashboard"], ["GET", "/admin/orders"], ["POST", "/upload/image"]];
let bad = needAuth.filter(() => false);
for (const [m, u] of needAuth) { const r = await call(m, u, m === "GET" ? undefined : {}); if (r.s !== 401) bad.push(`${m} ${u} → ${r.s}`); }
rec("AuthN", "Protected endpoints reject requests without a token", bad.length ? "FAIL" : "PASS", bad.join(", ") || `${needAuth.length} endpoints → 401`);

// ---------- 2. token tampering ----------
const [h, p, s] = TC.split(".");
const payload = JSON.parse(Buffer.from(p, "base64url").toString());
const forged = [h, Buffer.from(JSON.stringify({ ...payload, role: "ADMIN" })).toString("base64url"), s].join(".");
const noneTok = [Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url"), Buffer.from(JSON.stringify({ ...payload, role: "ADMIN" })).toString("base64url"), ""].join(".");
const r1 = await call("GET", "/admin/dashboard", undefined, forged), r2 = await call("GET", "/admin/dashboard", undefined, noneTok), r3 = await call("GET", "/auth/me", undefined, "garbage.token.here");
rec("AuthN", "Forged JWT (payload edited) rejected", r1.s === 401 ? "PASS" : "FAIL", `status ${r1.s}`);
rec("AuthN", "JWT with alg=none rejected", r2.s === 401 ? "PASS" : "FAIL", `status ${r2.s}`);
rec("AuthN", "Malformed token rejected", r3.s === 401 ? "PASS" : "FAIL", `status ${r3.s}`);
rec("AuthN", "Token payload contents", "INFO", `claims: ${Object.keys(payload).join(", ")} · expires in ${payload.exp ? Math.round((payload.exp * 1000 - Date.now()) / 86400000) + " days" : "never"}`);
if (payload.exp && (payload.exp * 1000 - Date.now()) / 86400000 > 3) rec("AuthN", "Long-lived access token", "WARN", "token valid for days; no refresh/rotation and stored in localStorage (XSS would expose it)");

// ---------- 3. admin authorisation ----------
const adminRoutes = [["GET", "/admin/dashboard"], ["GET", "/admin/orders"], ["GET", "/admin/customers"], ["GET", "/admin/staff"], ["GET", "/admin/settings"], ["PUT", "/admin/settings/shipping"], ["GET", "/admin/activity"], ["GET", "/admin/inventory"], ["POST", "/admin/coupons"], ["PUT", "/admin/products/x"], ["POST", "/admin/products/spec"], ["GET", "/pricing/admin/master"], ["PUT", "/pricing/admin/master"], ["POST", "/pricing/admin/rate"], ["POST", "/payments/refund/x"], ["POST", "/banners"], ["POST", "/categories"], ["POST", "/collections"], ["GET", "/admin/kits"], ["POST", "/kits/spec"], ["GET", "/admin/chat/sessions"], ["GET", "/admin/master/metals"], ["POST", "/admin/staff"], ["GET", "/admin/reviews"]];
bad = [];
for (const [m, u] of adminRoutes) { const r = await call(m, u, m === "GET" ? undefined : {}, TC); if (![401, 403, 404].includes(r.s)) bad.push(`${m} ${u} → ${r.s}`); else if (r.s === 404) bad.push(`(404 ${u})`); }
const real = bad.filter((x) => !x.startsWith("("));
rec("AuthZ", "Customer token blocked from every admin endpoint", real.length ? "FAIL" : "PASS", real.join(", ") || `${adminRoutes.length} routes → 403${bad.length ? " · " + bad.join(" ") : ""}`);

// ---------- 4. IDOR (customer B touching customer A's data) ----------
const ordersA = (await call("GET", "/orders/my-orders?limit=1", undefined, TC)).j.data || [];
const addrA = (await call("GET", "/auth/addresses", undefined, TC)).j.data || [];
if (ordersA[0]) {
  const o = await call("GET", `/orders/${ordersA[0].id}`, undefined, TB);
  rec("IDOR", "Read another customer's order", [403, 404].includes(o.s) ? "PASS" : "FAIL", `status ${o.s}`);
  const c = await call("POST", `/orders/${ordersA[0].id}/cancel`, {}, TB);
  rec("IDOR", "Cancel another customer's order", [403, 404].includes(c.s) ? "PASS" : "FAIL", `status ${c.s}`);
  const pc = await call("POST", "/payments/create", { orderId: ordersA[0].id }, TB);
  rec("IDOR", "Start payment for another customer's order", [403, 404].includes(pc.s) ? "PASS" : "FAIL", `status ${pc.s} ${pc.j.message || ""}`);
  const ps = await call("GET", `/payments/status/${ordersA[0].id}`, undefined, TB);
  rec("IDOR", "Read payment status of another customer's order", [403, 404].includes(ps.s) ? "PASS" : (ps.s === 401 ? "PASS" : "FAIL"), `status ${ps.s}`);
}
if (addrA[0]) {
  const u = await call("PUT", `/auth/addresses/${addrA[0].id}`, { city: "Hacked" }, TB);
  const d = await call("DELETE", `/auth/addresses/${addrA[0].id}`, undefined, TB);
  rec("IDOR", "Edit / delete another customer's address", [403, 404].includes(u.s) && [403, 404].includes(d.s) ? "PASS" : "FAIL", `PUT ${u.s}, DELETE ${d.s}`);
  const ord = await call("POST", "/orders", { shippingAddressId: addrA[0].id, paymentMethod: "RAZORPAY" }, TB);
  rec("IDOR", "Order shipped to another customer's saved address", ord.s >= 400 ? "PASS" : "FAIL", `status ${ord.s} ${ord.j.message || ""}`);
}
const pStud = (await call("GET", "/products/brilliant-solitaire-studs")).j.data;
await call("POST", "/cart/add", { productId: pStud.id, quantity: 1, selection: pStud.pricing.quote.selection }, TC);
const cartA = (await call("GET", "/cart", undefined, TC)).j.data;
if (cartA.items[0]) {
  const u = await call("PUT", `/cart/${cartA.items[0].id}`, { quantity: 9 }, TB);
  const d = await call("DELETE", `/cart/${cartA.items[0].id}`, undefined, TB);
  rec("IDOR", "Change / remove another customer's bag line", [403, 404].includes(u.s) && [403, 404].includes(d.s) ? "PASS" : "FAIL", `PUT ${u.s}, DELETE ${d.s}`);
}
await call("DELETE", "/cart", undefined, TC);

// ---------- 5. mass assignment ----------
const meB = (await call("GET", "/auth/me", undefined, TB)).j.data;
rec("Mass assignment", "Register with role=ADMIN is ignored", meB?.role === "CUSTOMER" ? "PASS" : "FAIL", `role saved as ${meB?.role}`);
const prof = await call("PUT", "/auth/profile", { name: "QA Sec B", role: "ADMIN", email: "taken@example.com", isActive: false, password: "x" }, TB);
const meB2 = (await call("GET", "/auth/me", undefined, TB)).j.data;
rec("Mass assignment", "Profile update can't change role / email / status / password", meB2?.role === "CUSTOMER" && meB2?.email === emailB && meB2?.isActive !== false ? "PASS" : "FAIL", `status ${prof.s}; role ${meB2?.role}, email ${meB2?.email === emailB ? "unchanged" : meB2?.email}`);
await call("POST", "/cart/add", { productId: pStud.id, quantity: 1, selection: pStud.pricing.quote.selection, price: 1, total: 1 }, TB);
const cartB = (await call("GET", "/cart", undefined, TB)).j.data;
rec("Mass assignment", "Client can't set item price in the bag", cartB.items[0]?.price > 100 ? "PASS" : "FAIL", `server price ₹${cartB.items[0]?.price}`);
const addrB = await call("POST", "/auth/addresses", { fullName: "QA B", phone: "9876543210", addressLine1: "1 Sec Rd", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India", userId: (meB || {}).id }, TB);
const ordB = await call("POST", "/orders", { shippingAddressId: addrB.j.data?.id, paymentMethod: "RAZORPAY", total: 1, subtotal: 1, discount: 999999 }, TB);
rec("Mass assignment", "Client can't set order total / discount", ordB.j.data && Number(ordB.j.data.total) > 100 ? "PASS" : "FAIL", `order total ₹${ordB.j.data?.total}`);

// ---------- 6. payment integrity ----------
if (ordB.j.data) {
  const pay = await call("POST", "/payments/create", { orderId: ordB.j.data.id }, TB);
  const v = await call("POST", "/payments/verify", { orderId: ordB.j.data.id, razorpay_order_id: pay.j.data?.razorpayOrderId, razorpay_payment_id: "pay_fake123", razorpay_signature: "deadbeef" }, TB);
  rec("Payments", "Fake payment signature rejected", v.s >= 400 && !/success/i.test(v.j.message || "") ? "PASS" : "FAIL", `status ${v.s} ${v.j.message || ""}`);
  const sim = await call("POST", "/payments/verify", { orderId: ordB.j.data.id, razorpay_order_id: pay.j.data?.razorpayOrderId, razorpay_payment_id: "pay_sim_1", razorpay_signature: "simulated" }, TB);
  rec("Payments", "'simulated' signature not accepted when Razorpay keys are set", sim.s >= 400 ? "PASS" : "FAIL", `status ${sim.s} ${sim.j.message || ""}`);
  rec("Payments", "Razorpay amount comes from the server order", pay.j.data?.amount === Math.round(Number(ordB.j.data.total) * 100) ? "PASS" : "FAIL", `paise ${pay.j.data?.amount}`);
  const cancel = await call("POST", `/orders/${ordB.j.data.id}/cancel`, {}, TB);
  void cancel;
}

// ---------- 7. login abuse ----------
const wrongPw = await call("POST", "/auth/login", { email: "customer.demo@luxejewels.com", password: "nope-wrong" });
const noUser = await call("POST", "/auth/login", { email: "nobody.here.qa@example.com", password: "nope-wrong" });
rec("AuthN", "No user enumeration on login (same message for unknown email and wrong password)", wrongPw.j.message === noUser.j.message && wrongPw.s === noUser.s ? "PASS" : "FAIL", `"${wrongPw.j.message}" vs "${noUser.j.message}"`);
const dupReg = await call("POST", "/auth/register", { name: "x", email: "customer.demo@luxejewels.com", password: "Abcdefg1" });
rec("AuthN", "Register reveals whether an email has an account", "INFO", `status ${dupReg.s}: "${dupReg.j.message}" (common trade-off; consider a neutral message)`);
let limited = 0, statuses = [];
const emailBF = `qa.bf.${Date.now()}@example.com`; await call("POST", "/auth/register", { name: "QA Brute", email: emailBF, password: "QaBrute@2026" });
for (let i = 0; i < 25; i++) { const r = await call("POST", "/auth/login", { email: emailBF, password: "Wrong-" + i }); statuses.push(r.s); if (r.s === 429) { limited = i + 1; break; } }
rec("AuthN", "Brute-force protection on login", limited ? "PASS" : "FAIL", limited ? `blocked (429) after ${limited} wrong tries` : `25 wrong passwords all answered (${[...new Set(statuses)].join("/")}) — no lockout or rate limit`);
const weak = await call("POST", "/auth/register", { name: "Weak", email: `qa.weak.${Date.now()}@example.com`, password: "12345678" });
rec("AuthN", "Weak password rejected by the server", weak.s === 400 ? "PASS" : "FAIL", `status ${weak.s}`);
const custOnAdmin = await call("POST", "/auth/admin/login", { email: CUSTOMER.email, password: CUSTOMER.password });
rec("AuthN", "Customer account can't use the admin login", custOnAdmin.s >= 400 ? "PASS" : "FAIL", `status ${custOnAdmin.s}`);
const chg = await call("PUT", "/auth/change-password", { currentPassword: "wrong", newPassword: "NewPass@2026" }, TB);
rec("AuthN", "Change password needs the current password", chg.s >= 400 ? "PASS" : "FAIL", `status ${chg.s} ${chg.j.message || ""}`);

// ---------- 8. injection / XSS ----------
const sqli = await call("GET", "/products?search=" + encodeURIComponent("' OR 1=1; DROP TABLE users;--"));
rec("Injection", "SQL-injection text in search handled safely", sqli.s === 200 && (sqli.j.data || []).length === 0 ? "PASS" : "FAIL", `status ${sqli.s}, ${(sqli.j.data || []).length} results`);
const sqli2 = await call("GET", "/products?category=" + encodeURIComponent("rings' OR '1'='1") + "&sort=" + encodeURIComponent("name; DROP"));
rec("Injection", "Injection text in filters/sort handled safely", sqli2.s < 500 ? "PASS" : "FAIL", `status ${sqli2.s}`);
const xssName = '<img src=x onerror=alert(1)>';
const xssAddr = await call("POST", "/auth/addresses", { fullName: xssName, phone: "9876543210", addressLine1: "<script>alert(1)</script>", city: "Pune", state: "Maharashtra", postalCode: "411001", country: "India" }, TB);
rec("Injection", "HTML/script in user text is stored as-is (React escapes it on display)", xssAddr.s < 300 ? "WARN" : "PASS", xssAddr.s < 300 ? "stored raw — safe in React pages, but sanitise before using in emails/PDFs/admin exports" : `rejected (${xssAddr.s})`);
const big = await call("POST", "/auth/login", { email: "a".repeat(200000) + "@x.com", password: "x" });
rec("Injection", "Oversized request body handled", big.s === 413 || big.s === 400 || big.s === 401 ? "PASS" : "FAIL", `status ${big.s}`);
const proto = await call("POST", "/cart/guest-quote", JSON.parse('{"items":[{"key":"a","productId":"x","__proto__":{"isAdmin":true},"selection":{"__proto__":{"polluted":1}}}]}'));
rec("Injection", "Prototype-pollution payload in JSON", proto.s < 500 ? "PASS" : "FAIL", `status ${proto.s}`);

// ---------- 9. data exposure ----------
const pubProd = (await call("GET", `/products/${pStud.slug}`)).text;
const leaks = ["costPrice", "\"cost\"", "margin", "makingCost", "supplier", "passwordHash", "\"password\""].filter((k) => pubProd.includes(k));
rec("Data exposure", "Public product JSON has no cost / margin / supplier fields", leaks.length ? "FAIL" : "PASS", leaks.join(", ") || "clean");
const kitTxt = (await call("GET", "/kits/kundan-hathphool")).text;
const kleaks = ["costPrice", "\"cost\"", "margin", "makingCost"].filter((k) => kitTxt.includes(k));
rec("Data exposure", "Public set JSON has no cost / margin fields", kleaks.length ? "FAIL" : "PASS", kleaks.join(", ") || "clean");
const meTxt = (await call("GET", "/auth/me", undefined, TC)).text;
rec("Data exposure", "/auth/me doesn't return the password hash", /\$2[aby]\$|"password"/.test(meTxt) ? "FAIL" : "PASS", "");
const custList = (await call("GET", "/admin/customers?limit=50", undefined, TA)).text;
rec("Data exposure", "Admin customer list doesn't return password hashes", /\$2[aby]\$/.test(custList) ? "FAIL" : "PASS", "");
const err500 = await call("GET", "/orders/%E0%A4%A", undefined, TC);
rec("Data exposure", "Errors don't leak stack traces", /at .*\.js:\d+|node_modules|prisma\./i.test(err500.text) ? "FAIL" : "PASS", `status ${err500.s}`);
const reviews = (await call("GET", `/reviews/product/${pStud.id}`)).text;
rec("Data exposure", "Public reviews don't expose reviewer emails", /@[a-z0-9-]+\.[a-z]{2,}/i.test(reviews) ? "FAIL" : "PASS", "");

// ---------- 10. headers / CORS ----------
const hr = await fetch(B.replace("/api", "") + "/health");
const hdr = (n) => hr.headers.get(n);
const want = { "x-content-type-options": "nosniff", "x-frame-options": null, "strict-transport-security": null, "content-security-policy": null, "referrer-policy": null };
const missing = Object.keys(want).filter((k) => !hdr(k));
rec("Headers", "Security headers (helmet)", missing.length ? "WARN" : "PASS", missing.length ? `missing: ${missing.join(", ")}` : "nosniff, frame, HSTS, CSP, referrer present");
rec("Headers", "X-Powered-By hidden", hdr("x-powered-by") ? "FAIL" : "PASS", hdr("x-powered-by") || "");
const evil = await fetch(B + "/products?limit=1", { headers: { Origin: "https://evil.example.com" } });
const acao = evil.headers.get("access-control-allow-origin");
rec("CORS", "Unknown origins not allowed", !acao || acao === "http://localhost:5173" ? "PASS" : "FAIL", `ACAO: ${acao || "(none)"}`);
const cred = evil.headers.get("access-control-allow-credentials");
if (acao === "*" && cred === "true") rec("CORS", "Wildcard origin with credentials", "FAIL", "");

// ---------- 11. uploads ----------
const fd = new FormData(); fd.append("image", new Blob(["<?php echo 1; ?>"], { type: "application/x-php" }), "shell.php");
const up1 = await fetch(B + "/upload/image", { method: "POST", headers: { Authorization: "Bearer " + TC }, body: fd });
rec("Uploads", "Customer can't upload files", up1.status === 403 || up1.status === 401 ? "PASS" : "FAIL", `status ${up1.status}`);
const fd2 = new FormData(); fd2.append("image", new Blob(["<?php echo 1; ?>"], { type: "application/x-php" }), "shell.php");
const up2 = await fetch(B + "/upload/image", { method: "POST", headers: { Authorization: "Bearer " + TA }, body: fd2 });
rec("Uploads", "Non-image file rejected (admin)", up2.status >= 400 ? "PASS" : "FAIL", `status ${up2.status}`);

// ---------- 12. other surfaces ----------
const hook = await call("POST", "/webhooks/tawk", { event: "chat:start", chatId: "qa-fake", visitor: { name: "spoof" } });
rec("Webhooks", "Tawk webhook rejects unsigned requests", hook.s === 401 || hook.s === 403 ? "PASS" : "FAIL", `status ${hook.s} ${hook.j.message || ""}`);
const ai = await call("POST", "/ai/tools/search-products", { query: "ring" });
rec("API keys", "AI tool endpoints need an API key", ai.s === 401 || ai.s === 403 ? "PASS" : "FAIL", `status ${ai.s}`);
const gq = await call("POST", "/cart/guest-quote", { items: Array.from({ length: 500 }, (_, i) => ({ key: "k" + i, productId: pStud.id, quantity: 1000, selection: {} })) });
rec("Abuse", "Guest quote caps list size and quantity", gq.s === 200 && gq.j.data.items.length <= 30 && gq.j.data.items.every((i) => i.quantity <= 10) ? "PASS" : "FAIL", `${gq.j.data?.items?.length} lines, max qty ${Math.max(...(gq.j.data?.items || []).map((i) => i.quantity))}`);
let rl = 0; for (let i = 0; i < 120; i++) { const r = await fetch(B + "/settings"); if (r.status === 429) { rl = i + 1; break; } }
rec("Abuse", "General API rate limit", rl ? "PASS" : "WARN", rl ? `429 after ${rl} quick requests` : "120 quick requests all served (limit may be high or per-route)");
const coupons = await call("GET", "/coupons/available");
rec("Data exposure", "Public coupon list", "INFO", `status ${coupons.s}: ${(coupons.j.data || []).length} coupons listed publicly (fine if intended)`);

fs.writeFileSync(OUT + "/sec.json", JSON.stringify({ results, emailB }, null, 1));
const c = (st) => results.filter((r) => r.status === st).length;
console.log(`\nPASS ${c("PASS")} · FAIL ${c("FAIL")} · WARN ${c("WARN")} · INFO ${c("INFO")}`);
