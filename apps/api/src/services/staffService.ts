// Staff and role management rules. Routes are owner-only (config/adminAccess.ts); these
// rules keep the store from locking itself out.
import { z } from "zod";
import { roleBodySchema, isModuleKey, type PermissionMap, type AccessLevel } from "@luxe/shared/permissions";
import { staffRepository as repo } from "../repositories/staffRepository.ts";
import { badRequest, conflict, notFound } from "../lib/errors.ts";
import { hashPassword } from "../utils/password.js";

const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");
const phone = z.string().trim().max(20).optional().nullable().transform((v) => v || null);

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  phone,
  password,
  staffRoleId: z.string().min(1, "Choose a role"),
});
export const updateStaffSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone,
  isActive: z.boolean().optional(),
  staffRoleId: z.string().min(1).optional(),
});

const parse = <T>(schema: z.ZodType<T>, body: unknown): T => {
  const r = schema.safeParse(body ?? {});
  if (!r.success) {
    throw badRequest(r.error.issues[0]?.message ?? "Invalid input", {
      code: "VALIDATION",
      details: r.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    });
  }
  return r.data;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "role";

function roleView(r: Awaited<ReturnType<typeof repo.listRoles>>[number]) {
  const permissions: PermissionMap = {};
  for (const p of r.permissions) if (isModuleKey(p.module)) permissions[p.module] = (p.level === "WRITE" ? "write" : "read") as AccessLevel;
  return {
    id: r.id, key: r.key, name: r.name, description: r.description, isSystem: r.isSystem, isOwner: r.isOwner,
    permissions, staffCount: r._count.users, updatedAt: r.updatedAt,
  };
}

async function assignableRole(id: string) {
  const role = await repo.findRole(id);
  if (!role) throw badRequest("That role does not exist", { code: "VALIDATION" });
  return role;
}

export const staffService = {
  list: () => repo.listStaff(),

  async create(body: unknown) {
    const d = parse(createStaffSchema, body);
    await assignableRole(d.staffRoleId);
    if (await repo.emailTaken(d.email)) throw conflict("A user with this email already exists");
    return repo.createStaff({ ...d, password: await hashPassword(d.password) });
  },

  async update(actorId: string, id: string, body: unknown) {
    const d = parse(updateStaffSchema, body);
    const target = await repo.findStaff(id);
    if (!target) throw notFound("Staff member not found");
    const self = target.id === actorId;
    if (self && d.isActive === false) throw badRequest("You can't deactivate your own account");
    if (self && d.staffRoleId && d.staffRoleId !== target.staffRoleId) throw badRequest("You can't change your own role");

    let losesOwner = false;
    if (d.staffRoleId) losesOwner = !(await assignableRole(d.staffRoleId)).isOwner;
    if (d.isActive === false) losesOwner = true;
    if (losesOwner && target.isActive && target.staffRole?.isOwner && (await repo.countActiveOwners(target.id)) === 0) {
      throw badRequest("At least one active owner must remain");
    }
    return repo.updateStaff(id, d);
  },

  async remove(actorId: string, id: string) {
    const target = await repo.findStaff(id);
    if (!target) throw notFound("Staff member not found");
    if (target.id === actorId) throw badRequest("You can't remove your own account");
    if (target.isActive && target.staffRole?.isOwner && (await repo.countActiveOwners(target.id)) === 0) {
      throw badRequest("At least one active owner must remain");
    }
    await repo.deleteStaff(id);
    return { id, email: target.email };
  },

  listRoles: async () => (await repo.listRoles()).map(roleView),

  async createRole(body: unknown) {
    const d = parse(roleBodySchema, body);
    if (await repo.roleNameTaken(d.name)) throw conflict("A role with this name already exists");
    let key = slug(d.name);
    for (let i = 2; await repo.roleKeyTaken(key); i++) key = `${slug(d.name)}_${i}`;
    return repo.createRole({ key, name: d.name, description: d.description, permissions: d.permissions });
  },

  async updateRole(id: string, body: unknown) {
    const d = parse(roleBodySchema, body);
    const role = await repo.findRole(id);
    if (!role) throw notFound("Role not found");
    if (role.isOwner) throw badRequest("The owner role always has full access and can't be edited");
    if (await repo.roleNameTaken(d.name, id)) throw conflict("A role with this name already exists");
    return repo.updateRole(id, { name: d.name, description: d.description, permissions: d.permissions });
  },

  async removeRole(id: string) {
    const role = await repo.findRole(id);
    if (!role) throw notFound("Role not found");
    if (role.isSystem) throw badRequest("Built-in roles can't be deleted; change their permissions instead");
    if (role._count.users > 0) throw conflict(`${role._count.users} staff member(s) still have this role; move them to another role first`);
    await repo.deleteRole(id);
    return { id, name: role.name };
  },
};
