// Wishlist rows (a product or a set saved by a shopper).
import prisma from "../config/database.js";

const FIRST_IMAGE = { orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }], take: 1 };

export const wishlistRepository = {
  listOf: (userId: string) =>
    prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        product: { include: { images: FIRST_IMAGE, category: true, _count: { select: { reviews: true } } } },
        kit: { include: { images: FIRST_IMAGE, category: true } },
      },
      orderBy: { createdAt: "desc" },
    }),

  /** Live products and sets by id, with what a card needs: for a guest's wishlist kept in the browser. */
  liveProducts: (ids: string[]) =>
    ids.length
      ? prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, include: { images: FIRST_IMAGE, category: true, _count: { select: { reviews: true } } } })
      : Promise.resolve([]),
  liveKits: (ids: string[]) =>
    ids.length ? prisma.productKit.findMany({ where: { id: { in: ids }, isActive: true }, include: { images: FIRST_IMAGE, category: true } }) : Promise.resolve([]),

  /** Adds many rows at once; ones already saved are skipped. */
  saveMany: (userId: string, targets: Array<{ productId: string } | { kitId: string }>) =>
    prisma.wishlistItem.createMany({ data: targets.map((t) => ({ userId, ...t })), skipDuplicates: true }),

  activeKitExists: async (id: string) => !!(await prisma.productKit.findFirst({ where: { id, isActive: true }, select: { id: true } })),
  activeProductExists: async (id: string) => !!(await prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true } })),

  findSaved: (userId: string, target: { productId: string } | { kitId: string }) => prisma.wishlistItem.findFirst({ where: { userId, ...target } }),
  save: (userId: string, target: { productId: string } | { kitId: string }) => prisma.wishlistItem.create({ data: { userId, ...target } }),

  /** id may be the wishlist row id, or the product / set id. */
  findByAnyId: (userId: string, id: string) =>
    prisma.wishlistItem.findFirst({ where: { userId, OR: [{ id }, { productId: id }, { kitId: id }] } }),
  remove: (id: string) => prisma.wishlistItem.delete({ where: { id } }),
};
