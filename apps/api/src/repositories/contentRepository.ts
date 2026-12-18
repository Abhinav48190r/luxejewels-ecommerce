// Info pages edited in Admin → Pages (a slug with no row shows the built-in text).
import prisma from "../config/database.js";

export interface ContentRow { title: string; eyebrow: string; summary: string; body: string }

export const contentRepository = {
  find: (slug: string) => prisma.contentPage.findUnique({ where: { slug } }),
  all: () => prisma.contentPage.findMany(),
  save: (slug: string, data: ContentRow, updatedById: string | null) =>
    prisma.contentPage.upsert({ where: { slug }, create: { slug, ...data, updatedById }, update: { ...data, updatedById } }),
  /** back to the built-in text */
  remove: (slug: string) => prisma.contentPage.deleteMany({ where: { slug } }),
};
