// Messages sent from the storefront's /contact form.
import type { ContactStatus, Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export interface MessageFilter {
  status?: ContactStatus;
  search?: string;
}

const whereFor = ({ status, search }: MessageFilter): Prisma.ContactMessageWhereInput => ({
  ...(status ? { status } : {}),
  ...(search
    ? { OR: [{ email: { contains: search, mode: "insensitive" as const } }, { name: { contains: search, mode: "insensitive" as const } }, { message: { contains: search, mode: "insensitive" as const } }] }
    : {}),
});

export const contactRepository = {
  create: (data: Prisma.ContactMessageUncheckedCreateInput) => prisma.contactMessage.create({ data }),
  find: (id: string) => prisma.contactMessage.findUnique({ where: { id } }),
  update: (id: string, data: Prisma.ContactMessageUncheckedUpdateInput) => prisma.contactMessage.update({ where: { id }, data }),

  page: async (filter: MessageFilter, skip: number, take: number) => {
    const where = whereFor(filter);
    const [total, rows, byStatus] = await Promise.all([
      prisma.contactMessage.count({ where }),
      prisma.contactMessage.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take }),
      prisma.contactMessage.groupBy({ by: ["status"], _count: true }),
    ]);
    const counts = { NEW: 0, ANSWERED: 0, CLOSED: 0 } as Record<ContactStatus, number>;
    for (const r of byStatus) counts[r.status] = r._count;
    return { total, rows, counts };
  },
};
