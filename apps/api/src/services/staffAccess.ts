// Turns a user's staff role (as loaded with the user) into the StaffAccess shape the
// middleware checks and the admin UI reads.
import { NO_ACCESS, isModuleKey, type StaffAccess, type PermissionMap } from "@luxe/shared/permissions";

export const STAFF_ROLE_SELECT = {
  select: { id: true, key: true, name: true, isOwner: true, permissions: { select: { module: true, level: true } } },
} as const;

interface LoadedRole {
  id: string;
  key: string;
  name: string;
  isOwner: boolean;
  permissions: { module: string; level: "READ" | "WRITE" }[];
}

export function toStaffAccess(role: LoadedRole | null | undefined): StaffAccess {
  if (!role) return NO_ACCESS;
  const permissions: PermissionMap = {};
  for (const p of role.permissions) if (isModuleKey(p.module)) permissions[p.module] = p.level === "WRITE" ? "write" : "read";
  return { roleId: role.id, roleKey: role.key, roleName: role.name, isOwner: role.isOwner, permissions };
}
