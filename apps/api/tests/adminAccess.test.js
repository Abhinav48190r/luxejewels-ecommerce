// Every staff-only route must belong to a module (config/adminAccess.ts). Reads the
// committed OpenAPI spec, which CI keeps in step with the mounted routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findAccessRule, levelFor } from "../src/config/adminAccess.ts";

const spec = JSON.parse(readFileSync(new URL("../../../docs/openapi.json", import.meta.url), "utf8"));
const staffOps = [];
for (const [path, ops] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(ops)) {
    if (/Admin or staff/.test(op.description || "")) staffOps.push([method.toUpperCase(), path.replace(/\{[^}]+\}/g, "x")]);
  }
}

test("the spec lists staff routes", () => {
  assert.ok(staffOps.length > 100, `only ${staffOps.length}`);
});

test("every staff route maps to a module or is owner only", () => {
  const unmapped = staffOps.filter(([m, p]) => !findAccessRule(m, p)).map((x) => x.join(" "));
  assert.deepEqual(unmapped, []);
});

test("rules match whole path segments and ignore /api and the query string", () => {
  assert.equal(findAccessRule("GET", "/api/admin/orders/abc?x=1")?.modules[0], "orders");
  assert.equal(findAccessRule("GET", "/api/admin/ordersX"), null);
  assert.equal(findAccessRule("PUT", "/api/admin/staff/1")?.ownerOnly, true);
  assert.equal(findAccessRule("GET", "/api/admin/roles")?.ownerOnly, true);
  assert.deepEqual(findAccessRule("POST", "/api/upload/single/banners")?.modules, ["catalogue", "content"]);
});

test("GET needs read, changes need write, previews stay read", () => {
  assert.equal(levelFor("GET", findAccessRule("GET", "/api/admin/coupons")), "read");
  assert.equal(levelFor("DELETE", findAccessRule("DELETE", "/api/admin/coupons/1")), "write");
  assert.equal(levelFor("POST", findAccessRule("POST", "/api/pricing/admin/preview")), "read");
  assert.equal(levelFor("POST", findAccessRule("POST", "/api/pricing/admin/rate/approve")), "write");
  // editors may read the master; only pricing may change it
  assert.deepEqual(findAccessRule("GET", "/api/pricing/admin/master")?.modules, ["pricing", "catalogue"]);
  assert.deepEqual(findAccessRule("PUT", "/api/pricing/admin/master")?.modules, ["pricing"]);
});
