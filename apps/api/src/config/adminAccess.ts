// Which module guards each admin route. requireAdmin looks the request up here:
// GET/HEAD need "read", every other method needs "write" unless the rule says otherwise.
// A staff route with no rule is open to the owner only (deny by default), and
// tests/adminAccess.test.js fails if any admin route in the OpenAPI spec has no rule.
import type { AccessLevel, ModuleKey } from "@luxe/shared/permissions";

export interface AccessRule {
  /** Path prefix after /api, matched on whole segments. */
  prefix: string;
  /** Any one of these modules is enough. */
  modules: ModuleKey[];
  /** Only for these methods (default: all). */
  methods?: string[];
  /** Fixed level instead of the method default (e.g. a POST that only previews). */
  level?: AccessLevel;
  /** Owner only, whatever the role grants (staff and role management). */
  ownerOnly?: boolean;
}

const R = (prefix: string, modules: ModuleKey | ModuleKey[], extra: Partial<AccessRule> = {}): AccessRule => ({
  prefix,
  modules: Array.isArray(modules) ? modules : [modules],
  ...extra,
});

// Most specific prefixes first.
export const ADMIN_ACCESS: AccessRule[] = [
  R("/admin/staff", [], { ownerOnly: true }),
  R("/admin/roles", [], { ownerOnly: true }),
  R("/admin/dashboard", "reports"),
  R("/admin/analytics", "reports"),
  R("/admin/reports", "reports"),
  R("/admin/activity", "activity"),
  R("/admin/orders", "orders"),
  R("/admin/customers", "customers"),
  R("/admin/abandoned", "customers"),
  R("/admin/emails", "customers"),
  R("/admin/newsletter", "customers"),
  R("/admin/messages", "customers"),
  R("/admin/pages", "content"),
  R("/admin/products", "catalogue"),
  R("/admin/kits", "catalogue"),
  R("/admin/categories", "catalogue"),
  R("/admin/collections", "catalogue"),
  R("/admin/inventory", "inventory"),
  R("/admin/master", "pricing"),
  R("/admin/coupons", "coupons"),
  R("/admin/reviews", "reviews"),
  R("/admin/chat", "chat"),
  R("/admin/settings", "settings"),
  // the product and set editors read the master and preview prices, so catalogue staff may too
  R("/pricing/admin/preview", ["pricing", "catalogue"], { level: "read" }),
  R("/pricing/admin/master", ["pricing", "catalogue"], { methods: ["GET", "HEAD"] }),
  R("/pricing/admin", "pricing"),
  R("/payments/refund", "refunds"),
  R("/banners", "content"),
  R("/products", "catalogue"),
  R("/kits", "catalogue"),
  R("/categories", "catalogue"),
  R("/collections", "catalogue"),
  R("/upload", ["catalogue", "content"]),
];

const matches = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");

/** Find the rule for a request path (with or without the /api prefix and query string). */
export function findAccessRule(method: string, rawPath: string): AccessRule | null {
  const path = rawPath.split("?")[0]!.replace(/\/+$/, "").replace(/^\/api(?=\/|$)/, "") || "/";
  const m = method.toUpperCase();
  return ADMIN_ACCESS.find((r) => matches(path, r.prefix) && (!r.methods || r.methods.includes(m))) ?? null;
}

export const levelFor = (method: string, rule: AccessRule | null): AccessLevel =>
  rule?.level ?? (["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase()) ? "read" : "write");
