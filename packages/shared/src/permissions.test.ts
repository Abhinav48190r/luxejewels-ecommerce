import { test } from "node:test";
import assert from "node:assert/strict";
import { can, SYSTEM_ROLES, roleBodySchema, isModuleKey, MODULE_KEYS } from "./permissions.ts";

test("write implies read; read does not allow write; owner does everything", () => {
  const a = { isOwner: false, permissions: { orders: "read" as const, coupons: "write" as const } };
  assert.equal(can(a, "orders", "read"), true);
  assert.equal(can(a, "orders", "write"), false);
  assert.equal(can(a, "coupons", "read"), true);
  assert.equal(can(a, "settings", "read"), false);
  assert.equal(can({ isOwner: true, permissions: {} }, "settings", "write"), true);
  assert.equal(can(null, "orders"), false);
});

test("system roles only name real modules and have unique ids and keys", () => {
  const ids = new Set(SYSTEM_ROLES.map((r) => r.id)), keys = new Set(SYSTEM_ROLES.map((r) => r.key));
  assert.equal(ids.size, SYSTEM_ROLES.length);
  assert.equal(keys.size, SYSTEM_ROLES.length);
  for (const r of SYSTEM_ROLES) for (const k of Object.keys(r.permissions)) assert.ok(isModuleKey(k), `${r.key}: ${k}`);
  assert.equal(SYSTEM_ROLES.filter((r) => r.isOwner).length, 1);
});

test("role body drops 'none' entries and rejects unknown modules", () => {
  const ok = roleBodySchema.parse({ name: "Packer", permissions: { orders: "read", coupons: null } });
  assert.deepEqual(ok.permissions, { orders: "read" });
  assert.equal(roleBodySchema.safeParse({ name: "X1", permissions: { toString: "read" } }).success, false);
  assert.equal(roleBodySchema.safeParse({ name: "X1", permissions: { orders: "admin" } }).success, false);
  assert.ok(MODULE_KEYS.length >= 13);
});
