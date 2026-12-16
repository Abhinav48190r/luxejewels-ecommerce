// Batch G staff checks
import { API, ADMIN, CUSTOMER } from "../config.mjs";

const B = API;
const call = async (m, u, body, t) => {
  const r = await fetch(B + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
const ok = (n, c, i = "") => console.log(`${c ? "PASS" : "FAIL"}  ${n}${i ? "  — " + i : ""}`);
const TC = (await call("POST", "/auth/login", { email: CUSTOMER.email, password: CUSTOMER.password })).j;
const TAr = (await call("POST", "/auth/admin/login", { email: ADMIN.email, password: ADMIN.password })).j;
const TA = TAr.data.token, me = TAr.data.user;
let r = await call("PUT", `/admin/staff/${me.id}`, { isActive: false }, TA);
ok("Admin can't deactivate own account", r.s === 400, r.j.message);
r = await call("DELETE", `/admin/staff/${me.id}`, null, TA);
ok("Admin can't remove own account", r.s === 400, r.j.message);
r = await call("PUT", `/admin/staff/${TC.data.user.id}`, { isActive: false }, TA);
ok("Staff route refuses customer accounts", r.s === 404, r.j.message);
r = await call("PUT", `/admin/staff/${me.id}`, { name: me.name }, TA);
ok("Admin can still edit own name", r.s === 200);
