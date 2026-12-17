// Admin activity log: who changed what, and when.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export const activityRepository = {
  add: (entry: Prisma.ActivityLogUncheckedCreateInput) => prisma.activityLog.create({ data: entry }),

  page: (filter: { type?: string; search?: string }, skip: number, take: number) => {
    const where: Prisma.ActivityLogWhereInput = {};
    if (filter.type) where.type = filter.type;
    if (filter.search) {
      const q = { contains: filter.search, mode: "insensitive" as const };
      where.OR = [{ summary: q }, { userName: q }];
    }
    return Promise.all([prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }), prisma.activityLog.count({ where })]);
  },
};
