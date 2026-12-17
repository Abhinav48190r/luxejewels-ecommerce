// Staff roles and permissions (RBAC): what each role may read and change,
// owner-only staff/role management, and the guards that stop a lock-out.
import { API, ADMIN } from "../config.mjs";

const call = async (m, u, body, t) => {
  const r = await fetch(API + u, { method: m, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, j: await r.json().catch(() => ({})) };
};
let pass = 0, fail = 0;
const ok = (n, c, i = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${n}${i ? "  — " + i : ""}`); };
const login = async (email, password) => (await call("POST", "/auth/admin/login", { email, password })).j;

const owner = await login(ADMIN.email, ADMIN.password);
const TO = owner.data.token;
ok("owner login carries access with isOwner", owner.data.user.access?.isOwner === true, owner.data.user.access?.roleName);

const roles = (await call("GET", "/admin/roles", null, TO)).j.data;
ok("six built-in roles listed with the module catalogue", roles.roles.length >= 6 && !!roles.modules.orders, `${roles.roles.length} roles`);
const roleId = (key) => roles.roles.find((r) => r.key === key)?.id;

// a custom role: read orders, write coupons
const stamp = Date.now().toString(36);
let r = await call("POST", "/admin/roles", { name: `QA Coupon Clerk ${stamp}`, description: "QA", permissions: { orders: "read", coupons: "write", reviews: null } }, TO);
ok("owner creates a custom role", r.s === 201, r.j.message);
const clerkRole = r.j.data?.id;
r = await call("POST", "/admin/roles", { name: `QA Coupon Clerk ${stamp}`, permissions: {} }, TO);
ok("duplicate role name refused", r.s === 409);
r = await call("POST", "/admin/roles", { name: "QA Bad", permissions: { everything: "write" } }, TO);
ok("unknown module refused", r.s === 400);
r = await call("PUT", `/admin/roles/${roleId("owner")}`, { name: "Owner", permissions: {} }, TO);
ok("owner role can't be edited", r.s === 400);

// staff on that role
const email = `qa.clerk.${stamp}@example.com`, password = "Clerk@12345";
r = await call("POST", "/admin/staff", { name: "QA Clerk", email, password, staffRoleId: clerkRole }, TO);
ok("owner adds a staff member with a role", r.s === 201 && r.j.data?.staffRole?.id === clerkRole, r.j.message);
const clerkId = r.j.data?.id;
r = await call("POST", "/admin/staff", { name: "QA Weak", email: `qa.weak.${stamp}@example.com`, password: "short", staffRoleId: clerkRole }, TO);
ok("weak staff password refused", r.s === 400);
r = await call("POST", "/admin/staff", { name: "QA NoRole", email: `qa.norole.${stamp}@example.com`, password, staffRoleId: "nope" }, TO);
ok("unknown role refused", r.s === 400);

const clerk = await login(email, password);
const TC = clerk.data?.token;
ok("staff login returns its permissions", clerk.data?.user?.access?.permissions?.coupons === "write" && !clerk.data.user.access.isOwner);
const me = (await call("GET", "/auth/me", null, TC)).j.data;
ok("/auth/me returns the same access", me?.access?.permissions?.orders === "read");

r = await call("GET", "/admin/orders?limit=1", null, TC);
ok("read access: can list orders", r.s === 200);
// the permission check runs before the order lookup, so any id works
r = await call("PUT", `/admin/orders/${r.j.data?.[0]?.id || "none"}/status`, { status: "PROCESSING" }, TC);
ok("read access: can't change an order", r.s === 403 && r.j.code === "FORBIDDEN", r.j.message);
r = await call("GET", "/admin/coupons", null, TC);
ok("write access: can list coupons", r.s === 200);
r = await call("POST", "/admin/coupons", { code: `QA${stamp}`.toUpperCase().slice(0, 12), discountType: "PERCENTAGE", discountValue: 5, isActive: false, startDate: new Date().toISOString(), expiryDate: new Date(Date.now() + 864e5).toISOString() }, TC);
ok("write access: can create a coupon", r.s === 201, `${r.s} ${r.j.message || ""}`);
const couponId = r.j.data?.id;
for (const [m, u, label] of [["GET", "/admin/reviews", "reviews"], ["GET", "/admin/settings", "settings"], ["GET", "/admin/dashboard", "dashboard"], ["GET", "/pricing/admin/master", "pricing"], ["PUT", "/admin/settings/store", "settings change"], ["POST", "/payments/refund/x", "refunds"], ["POST", "/banners", "banners"]]) {
  r = await call(m, u, m === "GET" ? null : {}, TC);
  ok(`no access: ${label} is 403`, r.s === 403, `${r.s}`);
}
r = await call("GET", "/admin/staff", null, TC);
ok("non-owner can't see staff", r.s === 403 && /owner/i.test(r.j.message));
r = await call("POST", "/admin/roles", { name: "Escalate", permissions: { settings: "write" } }, TC);
ok("non-owner can't create roles", r.s === 403);
r = await call("PUT", `/admin/staff/${clerkId}`, { staffRoleId: roleId("owner") }, TC);
ok("non-owner can't promote self", r.s === 403);

// permission changes apply on the next request
r = await call("PUT", `/admin/roles/${clerkRole}`, { name: `QA Coupon Clerk ${stamp}`, permissions: { reviews: "read", catalogue: "read" } }, TO);
ok("owner changes the role", r.s === 200);
ok("change applies at once: coupons now 403", (await call("GET", "/admin/coupons", null, TC)).s === 403);
ok("change applies at once: reviews now 200", (await call("GET", "/admin/reviews", null, TC)).s === 200);
ok("catalogue staff can read the pricing master (product editor)", (await call("GET", "/pricing/admin/master", null, TC)).s === 200);
ok("but can't change it", (await call("PUT", "/pricing/admin/master", {}, TC)).s === 403);

// role in use can't be deleted; system roles never
r = await call("DELETE", `/admin/roles/${clerkRole}`, null, TO);
ok("role with staff can't be deleted", r.s === 409);
r = await call("DELETE", `/admin/roles/${roleId("support_executive")}`, null, TO);
ok("built-in role can't be deleted", r.s === 400);

// lock-out guards
const ownerId = owner.data.user.id;
r = await call("PUT", `/admin/staff/${ownerId}`, { staffRoleId: roleId("store_manager") }, TO);
ok("owner can't change own role", r.s === 400);
r = await call("PUT", `/admin/staff/${clerkId}`, { staffRoleId: roleId("owner") }, TO);
ok("owner promotes the clerk to owner", r.s === 200 && r.j.data?.staffRole?.isOwner === true);
r = await call("PUT", `/admin/staff/${clerkId}`, { staffRoleId: clerkRole }, TO);
ok("and moves them back", r.s === 200);
r = await call("PUT", `/admin/customers/${ownerId}/status`, { isActive: false }, TC);
ok("customers page can't touch staff accounts (no access)", r.s === 403);
r = await call("PUT", `/admin/customers/${ownerId}/status`, { isActive: false }, TO);
ok("customers endpoint refuses staff accounts", r.s === 400);

// deactivated staff are out at once
r = await call("PUT", `/admin/staff/${clerkId}`, { isActive: false }, TO);
ok("owner deactivates the clerk", r.s === 200);
ok("deactivated staff token stops working", (await call("GET", "/admin/reviews", null, TC)).s === 401);

// activity log has the role changes
const act = (await call("GET", "/admin/activity?limit=30", null, TO)).j.data;
const list = act?.items || act?.logs || act || [];
ok("role changes are in the activity log", JSON.stringify(list).includes(`QA Coupon Clerk ${stamp}`));

// cleanup
if (couponId) await call("DELETE", `/admin/coupons/${couponId}`, null, TO);
r = await call("DELETE", `/admin/staff/${clerkId}`, null, TO);
ok("cleanup: staff removed", r.s === 200);
r = await call("DELETE", `/admin/roles/${clerkRole}`, null, TO);
ok("cleanup: unused custom role deleted", r.s === 200);

console.log(`\n${pass} passed, ${fail} failed`);
