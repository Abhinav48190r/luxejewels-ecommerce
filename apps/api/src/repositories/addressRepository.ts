// A shopper's saved addresses. Every lookup is scoped to the owner.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export const addressRepository = {
  listOf: (userId: string) => prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
  countOf: (userId: string) => prisma.address.count({ where: { userId } }),
  findOwn: (userId: string, id: string) => prisma.address.findFirst({ where: { id, userId } }),

  /** Clears the default flag on the owner's addresses (all, or all but one). */
  clearDefault: (userId: string, exceptId?: string) =>
    prisma.address.updateMany({ where: exceptId ? { userId, NOT: { id: exceptId } } : { userId }, data: { isDefault: false } }),

  create: (data: Prisma.AddressUncheckedCreateInput) => prisma.address.create({ data }),
  update: (id: string, data: Prisma.AddressUpdateInput) => prisma.address.update({ where: { id }, data }),
  remove: (id: string) => prisma.address.delete({ where: { id } }),
};
