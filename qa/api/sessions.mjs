import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
// Feature H (httpOnly cookie sessions + refresh rotation) API checks.
const B = API;
const ORIGIN = WEB || "http://localhost:5173";
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(c ? "PASS" : "FAIL", n, i ? "— " + i : ""); };
const jar = () => ({ c: {} });
const cookieHeader = (j) => Object.entries(j.c).map(([k, v]) => `${k}=${v}`).join("; ");
const store = (j, res) => {
  for (const sc of res.headers.getSetCookie?.() || []) {
    const [kv] = sc.split(";"); const i = kv.indexOf("="); const k = kv.slice(0, i), v = kv.slice(i + 1);
    if (!v || /Expires=Thu, 01 Jan 1970/i.test(sc)) delete j.c[k]; else j.c[k] = v;
  }
};
const call = async (m, u, { body, j, csrf = true, bearer, origin = ORIGIN } = {}) => {
  const h = { "Content-Type": "application/json", Origin: origin };
  if (csrf) h["X-CSRF"] = "1";
  if (j && Object.keys(j.c).length) h.Cookie = cookieHeader(j);
  if (bearer) h.Authorization = "Bearer " + bearer;
  const r = await fetch(B + u, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (j) store(j, r);
  let d = {}; try { d = await r.json(); } catch {}
  return { s: r.status, j: d, r };
};
const EMAIL = CUSTOMER.email, PW = CUSTOMER.password;

const a = jar();
const login = await call("POST", "/auth/login", { body: { email: EMAIL, password: PW }, j: a });
const sc = login.r.headers.getSetCookie();
const at = sc.find((x) => x.startsWith("lj_at=")) || "", rt = sc.find((x) => x.startsWith("lj_rt=")) || "";
ok("login sets an httpOnly access cookie for /api", /HttpOnly/i.test(at) && /Path=\/api(;|$)/i.test(at) && /SameSite=Lax/i.test(at), at.split(";").slice(1).join(";"));
ok("refresh cookie is httpOnly and only for /api/auth", /HttpOnly/i.test(rt) && /Path=\/api\/auth/i.test(rt));
const payload = JSON.parse(Buffer.from(login.j.data.token.split(".")[1], "base64url").toString());
ok("body token lasts 15 minutes", payload.exp - payload.iat === 900, `${payload.exp - payload.iat}s`);

ok("cookie alone signs requests in", (await call("GET", "/auth/me", { j: a })).s === 200);
const noCsrf = await call("POST", "/cart/add", { j: a, csrf: false, body: { productId: "x", quantity: 1 } });
ok("cookie change without X-CSRF refused", noCsrf.s === 403, noCsrf.j.message);
const withCsrf = await call("POST", "/wishlist/add", { j: a, body: { productId: "nope" } });
ok("cookie change with X-CSRF reaches the route", withCsrf.s !== 403 && withCsrf.s !== 401, String(withCsrf.s));
const bearerOnly = await call("GET", "/auth/me", { bearer: login.j.data.token, csrf: false });
ok("Bearer token still works for scripts", bearerOnly.s === 200);

// CORS: a foreign site can't send the custom header
const pre = await fetch(B + "/cart/add", { method: "OPTIONS", headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "x-csrf,content-type" } });
ok("foreign origin can't pass CORS with X-CSRF", !pre.headers.get("access-control-allow-origin"), String(pre.status));

// refresh + rotation + theft detection
ok("refresh without X-CSRF refused", (await call("POST", "/auth/refresh", { j: { c: { ...a.c } }, csrf: false })).s === 403);
const oldRt = a.c.lj_rt;
const r1 = await call("POST", "/auth/refresh", { j: a });
ok("refresh gives new cookies", r1.s === 200 && a.c.lj_rt && a.c.lj_rt !== oldRt);
const thief = { c: { lj_rt: oldRt } };
const reuse = await call("POST", "/auth/refresh", { j: thief });
ok("re-used old refresh token refused", reuse.s === 401, reuse.j.message);
const after = await call("POST", "/auth/refresh", { j: a });
ok("…and every session of that user ended", after.s === 401);

// logout
const b = jar();
await call("POST", "/auth/login", { body: { email: EMAIL, password: PW }, j: b });
const out = await call("POST", "/auth/logout", { j: b });
ok("logout clears cookies", out.s === 200 && !b.c.lj_at && !b.c.lj_rt);
const ghost = { c: {} };
ghost.c.lj_rt = oldRt; // anything old
ok("refresh after logout refused", (await call("POST", "/auth/refresh", { j: ghost })).s === 401);

// password change ends other sessions
const c1 = jar(), c2 = jar();
await call("POST", "/auth/login", { body: { email: EMAIL, password: PW }, j: c1 });
await call("POST", "/auth/login", { body: { email: EMAIL, password: PW }, j: c2 });
const ch = await call("PUT", "/auth/change-password", { j: c1, body: { currentPassword: PW, newPassword: "Cookie@2026x" } });
ok("password changed", ch.s === 200);
ok("other browser can't refresh any more", (await call("POST", "/auth/refresh", { j: c2 })).s === 401);
ok("this browser continues", (await call("GET", "/auth/me", { j: c1 })).s === 200);
const back = await call("PUT", "/auth/change-password", { j: c1, body: { currentPassword: "Cookie@2026x", newPassword: PW } });
ok("demo password restored", back.s === 200);
console.log(`\n${pass} passed, ${fail} failed`);
