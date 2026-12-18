// Staff access control (RBAC). Each staff member has one role; a role grants a level
// ("read" or "write") per module. The owner role has every permission and manages staff.
// Used by the API (enforcement) and the admin UI (what to show).
import { z } from "zod";

export const MODULES = {
  reports: { label: "Dashboard & reports", hint: "Dashboard, analytics, sales report" },
  orders: { label: "Orders", hint: "Order list, status changes, cancellations" },
  refunds: { label: "Refunds", hint: "Issue refunds through the payment gateway" },
  catalogue: { label: "Catalogue", hint: "Products, sets, categories, collections, images" },
  inventory: { label: "Inventory", hint: "Stock levels, import and export" },
  pricing: { label: "Pricing & Master Panel", hint: "Metal rates, approvals, masters, making charges" },
  coupons: { label: "Coupons", hint: "Discount codes" },
  reviews: { label: "Reviews", hint: "Review moderation" },
  customers: { label: "Customers", hint: "Customer list, contact messages, abandoned bags, email log" },
  content: { label: "Content", hint: "Homepage banners and info pages" },
  chat: { label: "Chat", hint: "Customer chat history" },
  settings: { label: "Settings", hint: "Store, shipping, payment and module settings" },
  activity: { label: "Activity log", hint: "Who changed what" },
  bespoke: { label: "Bespoke studio", hint: "Custom design quotes and CAD stages" },
  goldScheme: { label: "Gold savings scheme", hint: "Enrolments, instalments, redemption" },
} as const;

export type ModuleKey = keyof typeof MODULES;
export const MODULE_KEYS = Object.keys(MODULES) as ModuleKey[];
export const ACCESS_LEVELS = ["read", "write"] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];
/** Granted levels per module; a missing module means no access. */
export type PermissionMap = Partial<Record<ModuleKey, AccessLevel>>;

export const isModuleKey = (k: unknown): k is ModuleKey => typeof k === "string" && Object.hasOwn(MODULES, k);

/** What the API sends to the admin UI about the signed-in staff member. */
export interface StaffAccess {
  roleId: string | null;
  roleKey: string | null;
  roleName: string | null;
  isOwner: boolean;
  permissions: PermissionMap;
}

export const NO_ACCESS: StaffAccess = { roleId: null, roleKey: null, roleName: null, isOwner: false, permissions: {} };

/** True when the access covers the level asked for. Write implies read. Owner can do everything. */
export function can(access: Pick<StaffAccess, "isOwner" | "permissions"> | null | undefined, module: ModuleKey, level: AccessLevel = "read"): boolean {
  if (!access) return false;
  if (access.isOwner) return true;
  const granted = access.permissions[module];
  return granted === "write" || (granted === "read" && level === "read");
}

/** Every module at write level: what the owner role effectively holds. */
export const ALL_WRITE: PermissionMap = Object.fromEntries(MODULE_KEYS.map((k) => [k, "write"])) as PermissionMap;

export const OWNER_ROLE_ID = "role_owner";

/** The roles created on install (PRD section 4). Only the owner role is locked. */
export const SYSTEM_ROLES: { id: string; key: string; name: string; description: string; isOwner: boolean; permissions: PermissionMap }[] = [
  { id: OWNER_ROLE_ID, key: "owner", name: "Owner", description: "Everything, including staff and roles", isOwner: true, permissions: ALL_WRITE },
  {
    id: "role_store_manager", key: "store_manager", name: "Store manager", description: "Orders, refunds, inventory, coupons, reviews", isOwner: false,
    permissions: { reports: "read", orders: "write", refunds: "write", inventory: "write", coupons: "write", reviews: "write", catalogue: "read", customers: "read", content: "write" },
  },
  {
    id: "role_pricing_manager", key: "pricing_manager", name: "Pricing manager", description: "Rates, approvals, Master Panel", isOwner: false,
    permissions: { reports: "read", pricing: "write", catalogue: "read" },
  },
  {
    id: "role_bespoke_designer", key: "bespoke_designer", name: "Bespoke designer", description: "Custom design quotes and CAD stages", isOwner: false,
    permissions: { bespoke: "write", catalogue: "read", customers: "read" },
  },
  {
    id: "role_scheme_executive", key: "scheme_executive", name: "Scheme executive", description: "Enrolments, in-store instalments, redemption", isOwner: false,
    permissions: { goldScheme: "write", customers: "read" },
  },
  {
    id: "role_support_executive", key: "support_executive", name: "Support executive", description: "Reads orders and customers, handles chat", isOwner: false,
    permissions: { orders: "read", customers: "read", chat: "write" },
  },
];

export const permissionMapSchema = z
  .record(z.string(), z.enum(ACCESS_LEVELS).nullable())
  .refine((m) => Object.keys(m).every(isModuleKey), { message: "Unknown module" })
  .transform((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v)) as PermissionMap);

export const roleBodySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  description: z.string().trim().max(200).optional().default(""),
  permissions: permissionMapSchema,
});
export type RoleBody = z.infer<typeof roleBodySchema>;
