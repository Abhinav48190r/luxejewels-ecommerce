// Staff members (users with role ADMIN) and their roles. Only this layer touches Prisma.
import prisma from "../config/database.js";
import type { AccessLevel, PermissionMap } from "@luxe/shared/permissions";

const ROLE_BRIEF = { select: { id: true, key: true, name: true, isOwner: true } } as const;
const STAFF_FIELDS = {
  id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, staffRole: ROLE_BRIEF,
} as const;

const toRows = (permissions: PermissionMap) =>
  Object.entries(permissions).map(([module, level]) => ({ module, level: (level as AccessLevel) === "write" ? "WRITE" as const : "READ" as const }));

export const staffRepository = {
  listStaff: () => prisma.user.findMany({ where: { role: "ADMIN" }, select: STAFF_FIELDS, orderBy: { createdAt: "asc" } }),

  findStaff: (id: string) => prisma.user.findFirst({ where: { id, role: "ADMIN" }, select: { ...STAFF_FIELDS, staffRoleId: true } }),

  emailTaken: async (email: string) => (await prisma.user.count({ where: { email } })) > 0,

  createStaff: (data: { name: string; email: string; phone: string | null; password: string; staffRoleId: string }) =>
    prisma.user.create({ data: { ...data, role: "ADMIN", isActive: true }, select: STAFF_FIELDS }),

  updateStaff: (id: string, data: { name?: string; phone?: string | null; isActive?: boolean; staffRoleId?: string }) =>
    prisma.user.update({ where: { id }, data, select: STAFF_FIELDS }),

  deleteStaff: (id: string) => prisma.user.delete({ where: { id } }),

  /** Active staff on an owner role, optionally leaving one user out. */
  countActiveOwners: (exceptUserId?: string) =>
    prisma.user.count({
      where: { role: "ADMIN", isActive: true, staffRole: { isOwner: true }, ...(exceptUserId ? { id: { not: exceptUserId } } : {}) },
    }),

  listRoles: () =>
    prisma.staffRole.findMany({
      orderBy: [{ isOwner: "desc" }, { isSystem: "desc" }, { name: "asc" }],
      include: { permissions: { select: { module: true, level: true } }, _count: { select: { users: true } } },
    }),

  findRole: (id: string) => prisma.staffRole.findUnique({ where: { id }, include: { _count: { select: { users: true } } } }),

  roleNameTaken: async (name: string, exceptId?: string) =>
    (await prisma.staffRole.count({ where: { name: { equals: name, mode: "insensitive" }, ...(exceptId ? { id: { not: exceptId } } : {}) } })) > 0,

  roleKeyTaken: async (key: string) => (await prisma.staffRole.count({ where: { key } })) > 0,

  createRole: (data: { key: string; name: string; description: string; permissions: PermissionMap }) =>
    prisma.staffRole.create({
      data: { key: data.key, name: data.name, description: data.description, permissions: { create: toRows(data.permissions) } },
    }),

  updateRole: (id: string, data: { name: string; description: string; permissions: PermissionMap }) =>
    prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: id } }),
      prisma.staffRole.update({
        where: { id },
        data: { name: data.name, description: data.description, permissions: { create: toRows(data.permissions) } },
      }),
    ]).then(([, role]) => role),

  deleteRole: (id: string) => prisma.staffRole.delete({ where: { id } }),
};
