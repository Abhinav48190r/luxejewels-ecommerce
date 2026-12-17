// Newsletter sign-ups from the storefront footer.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

export interface SubscriberFilter {
  status?: "active" | "unsubscribed";
  search?: string;
}

const whereFor = ({ status, search }: SubscriberFilter): Prisma.NewsletterSubscriberWhereInput => ({
  ...(status === "active" ? { unsubscribedAt: null } : status === "unsubscribed" ? { unsubscribedAt: { not: null } } : {}),
  ...(search ? { email: { contains: search, mode: "insensitive" as const } } : {}),
});

export const newsletterRepository = {
  findByEmail: (email: string) => prisma.newsletterSubscriber.findUnique({ where: { email } }),
  find: (id: string) => prisma.newsletterSubscriber.findUnique({ where: { id } }),
  create: (data: Prisma.NewsletterSubscriberUncheckedCreateInput) => prisma.newsletterSubscriber.create({ data }),
  /** Signs a past subscriber up again: a fresh consent date, no unsubscribe. */
  resubscribe: (id: string, source: string, userId: string | null) =>
    prisma.newsletterSubscriber.update({ where: { id }, data: { unsubscribedAt: null, createdAt: new Date(), source, ...(userId ? { userId } : {}) } }),
  unsubscribe: (id: string) => prisma.newsletterSubscriber.update({ where: { id }, data: { unsubscribedAt: new Date() } }),

  page: async (filter: SubscriberFilter, skip: number, take: number) => {
    const where = whereFor(filter);
    const [total, rows] = await Promise.all([
      prisma.newsletterSubscriber.count({ where }),
      prisma.newsletterSubscriber.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip, take }),
    ]);
    return { total, rows };
  },
  counts: async () => {
    const [active, unsubscribed] = await Promise.all([
      prisma.newsletterSubscriber.count({ where: { unsubscribedAt: null } }),
      prisma.newsletterSubscriber.count({ where: { unsubscribedAt: { not: null } } }),
    ]);
    return { active, unsubscribed };
  },
  /** Everything matching the filter, for the CSV export (capped so one export stays small). */
  all: (filter: SubscriberFilter, max = 50000) =>
    prisma.newsletterSubscriber.findMany({ where: whereFor(filter), orderBy: { createdAt: "desc" }, take: max }),
};
