// Feature G (forgot password) checks against the running API. Reads the code from the Ethereal
// test inbox via the preview link the server prints to its log. Restores the demo password at the end.
import fs from "fs";
import { API, HEALTH, WEB, ADMIN, CUSTOMER, RZP_SECRET, AI_KEY, SERVER_LOG, FIXTURES } from "../config.mjs";
const B = API;
const LOG = SERVER_LOG;
const EMAIL = CUSTOMER.email, PW = CUSTOMER.password, NEWPW = "Reset@2026x";
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(c ? "PASS" : "FAIL", n, i ? "— " + i : ""); };
const call = async (m, u, body, t) => {
  const t0 = Date.now();
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  return { s: r.status, j, ms: Date.now() - t0 };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const previewFor = async (since) => {
  for (let i = 0; i < 40; i++) {
    const lines = fs.readFileSync(LOG, "utf8").split("\n").slice(since);
    const hit = lines.reverse().find((l) => l.includes("[password-reset] to " + EMAIL));
    if (hit) return hit.split(": ").pop().trim();
    await sleep(1000);
  }
  return null;
};

const oldT = (await call("POST", "/auth/login", { email: EMAIL, password: PW })).j.data?.token;
const TA = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j.data?.token;

const unknown = await call("POST", "/auth/forgot-password", { email: "nobody.qa@example.com" });
const logLines = fs.readFileSync(LOG, "utf8").split("\n").length;
const known = await call("POST", "/auth/forgot-password", { email: EMAIL });
ok("same reply for unknown and real email", unknown.s === 200 && known.s === 200 && unknown.j.message === known.j.message, `${unknown.ms}ms vs ${known.ms}ms`);
ok("reply time doesn't reveal the account", Math.abs(unknown.ms - known.ms) < 400, `${unknown.ms}ms vs ${known.ms}ms`);
await call("POST", "/auth/forgot-password", { email: "admin.demo@luxejewels.com" });

const url = await previewFor(logLines - 1);
ok("reset mail sent to the test inbox", !!url, url || "no preview link in server log");
let code = null;
if (url) {
  const html = await (await fetch(url)).text();
  code = (html.match(/letter-spacing:8px[^>]*>(\d{6})</) || html.match(/\b(\d{6}) is your/) || [])[1] || null;
}
ok("code read from the email", /^\d{6}$/.test(code || ""), code ? "code found" : "not found");

const again = await call("POST", "/auth/forgot-password", { email: EMAIL });
await sleep(4000);
const adminMails = (await call("GET", "/admin/emails?kind=password-reset&limit=50", null, TA)).j.data || [];
const toCustomer = adminMails.filter((m) => m.to === EMAIL && Date.now() - new Date(m.createdAt).getTime() < 120000);
ok("asking again within a minute sends no second code", again.s === 200 && toCustomer.length === 1, `${toCustomer.length} mail(s)`);
ok("no reset mail for the admin account", !adminMails.some((m) => m.to === "admin.demo@luxejewels.com"));
ok("admin log hides the code", toCustomer[0] && !/\d{6}/.test(toCustomer[0].subject) && toCustomer[0].previewUrl === null, toCustomer[0]?.subject);
const full = toCustomer[0] ? (await call("GET", `/admin/emails/${toCustomer[0].id}`, null, TA)).j.data : null;
ok("stored email body hides the code", full && code && !full.html.includes(code));
const cust403 = await call("GET", "/admin/emails", null, oldT);
ok("customer can't read the email log", cust403.s === 403, String(cust403.s));

const weak = await call("POST", "/auth/reset-password", { email: EMAIL, code: code || "000000", newPassword: "weak" });
ok("weak new password rejected", weak.s === 400, weak.j.message);
const wrong = await call("POST", "/auth/reset-password", { email: EMAIL, code: code === "123456" ? "654321" : "123456", newPassword: NEWPW });
ok("wrong code rejected", wrong.s === 400, wrong.j.message);
const good = await call("POST", "/auth/reset-password", { email: EMAIL, code, newPassword: NEWPW });
ok("right code sets the password and signs in", good.s === 200 && !!good.j.data?.token, good.j.message);
const reuse = await call("POST", "/auth/reset-password", { email: EMAIL, code, newPassword: "Another@2026" });
ok("code can't be used twice", reuse.s === 400);
const old = await call("GET", "/auth/me", null, oldT);
ok("old sessions signed out", old.s === 401, String(old.s));
const relog = await call("POST", "/auth/login", { email: EMAIL, password: NEWPW });
ok("login with the new password", relog.s === 200);

// restore the demo password
const back = await call("PUT", "/auth/change-password", { currentPassword: NEWPW, newPassword: PW }, relog.j.data?.token);
ok("demo password restored", back.s === 200);
console.log(`\n${pass} passed, ${fail} failed`);
