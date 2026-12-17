// Categories, collections and banners. Only this layer talks to Prisma.
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import type { BannerBody, CategoryBody, CollectionBody } from "@luxe/shared/catalogue";

const primaryImage = { where: { isPrimary: true }, take: 1 } as const;

export const categoryRepository = {
  listActive: () =>
    prisma.category.findMany({ where: { isActive: true }, include: { _count: { select: { products: true } } }, orderBy: { name: "asc" } }),
  findBySlug: (slug: string) =>
    prisma.category.findUnique({
      where: { slug },
      include: { products: { where: { isActive: true }, include: { images: primaryImage } }, _count: { select: { products: true } } },
    }),
  findById: (id: string) => prisma.category.findUnique({ where: { id } }),
  uniqueSlug: (name: string) => generateUniqueSlug(name, prisma.category),
  create: (data: CategoryBody & { slug: string }) => prisma.category.create({ data }),
  update: (id: string, data: Partial<CategoryBody>) => prisma.category.update({ where: { id }, data }),
  archive: (id: string) => prisma.category.update({ where: { id }, data: { isActive: false } }),
};

// counts only what a shopper can open
const LIVE_COUNTS = {
  products: { where: { product: { isActive: true } } },
  kits: { where: { kit: { isActive: true } } },
} as const;

export const collectionRepository = {
  /** Only collections with at least one live piece or set, so shoppers never open an empty one. */
  listWithLiveItems: () =>
    prisma.collection.findMany({
      where: {
        isActive: true,
        OR: [{ products: { some: { product: { isActive: true } } } }, { kits: { some: { kit: { isActive: true } } } }],
      },
      include: { _count: { select: LIVE_COUNTS } },
    }),
  /**
   * A live collection with how many live pieces and sets it holds. The pieces and sets themselves
   * come from the listings (`/products?collection=`, `/kits?collection=`), which already hide
   * inactive items and page through them.
   */
  findLiveBySlug: (slug: string) =>
    prisma.collection.findFirst({ where: { slug, isActive: true }, include: { _count: { select: LIVE_COUNTS } } }),
  findById: (id: string) => prisma.collection.findUnique({ where: { id } }),
  uniqueSlug: (name: string) => generateUniqueSlug(name, prisma.collection),
  create: (data: CollectionBody & { slug: string }) => prisma.collection.create({ data }),
  update: (id: string, data: Partial<CollectionBody>) => prisma.collection.update({ where: { id }, data }),
  archive: (id: string) => prisma.collection.update({ where: { id }, data: { isActive: false } }),
};

export const bannerRepository = {
  listActive: (position?: BannerBody["position"]) =>
    prisma.banner.findMany({ where: { isActive: true, ...(position ? { position } : {}) }, orderBy: { sortOrder: "asc" } }),
  listAll: () => prisma.banner.findMany({ orderBy: [{ position: "asc" }, { sortOrder: "asc" }] }),
  findById: (id: string) => prisma.banner.findUnique({ where: { id } }),
  create: (data: BannerBody) => prisma.banner.create({ data }),
  update: (id: string, data: Partial<BannerBody>) => prisma.banner.update({ where: { id }, data }),
  remove: (id: string) => prisma.banner.delete({ where: { id } }),
};
