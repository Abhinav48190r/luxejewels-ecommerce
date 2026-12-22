// Sets (ProductKit): storefront listing, detail pages, homepage rails and admin status changes.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import type { GalleryImage } from "@luxe/shared/images";

/** Query-string filters for the set listing (values arrive as strings). */
export interface KitListQuery {
  search?: string;
  kitType?: string;
  category?: string;
  collection?: string;
  minPrice?: string;
  maxPrice?: string;
  metalType?: string;
  metalPurity?: string;
  ringCount?: string;
  occasion?: string;
  brand?: string;
  isActive?: string;
  isFeatured?: string;
  isBestSeller?: string;
  isNewArrival?: string;
  isCustomizable?: string;
  sort?: string;
}

const PRIMARY_IMAGE_CARD = { where: { isPrimary: true }, take: 1, select: { url: true, altText: true } };
const PRIMARY_IMAGE_URL = { where: { isPrimary: true }, take: 1, select: { url: true } };
const ALL_IMAGES = { orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }] };
const SET_LEVEL_STONES = { where: { kitComponentId: null }, orderBy: { sortOrder: "asc" as const } };
const COMPONENT_ORDER = [{ fingerSlot: "asc" as const }, { sortOrder: "asc" as const }];

const LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  shortDescription: true,
  basePrice: true,
  compareAtPrice: true,
  discount: true,
  kitType: true,
  ringCount: true,
  chainCount: true,
  isCustomizable: true,
  isFeatured: true,
  isBestSeller: true,
  isNewArrival: true,
  metalType: true,
  metalKarat: true,
  metalPurity: true,
  metalNetWeight: true,
  totalMetalWeight: true,
  stoneWeight: true,
  otherWeight: true,
  makingChargeValue: true,
  wastagePercent: true,
  isHallmarked: true,
  stoneType: true,
  occasion: true,
  totalWeightGrams: true,
  totalCaratWeight: true,
  setSpec: true, // used for parts count only (stripped before sending)
  category: { select: { id: true, name: true, slug: true } },
  images: PRIMARY_IMAGE_CARD,
  components: {
    select: {
      id: true,
      role: true,
      componentName: true,
      componentSize: true,
      metalNetWeight: true,
      componentMetalType: true,
      componentMetalKarat: true,
      makingChargeValue: true,
      wastagePercent: true,
      quantity: true,
    },
  },
  _count: { select: { components: true } },
};

const RAIL_SELECT = {
  setSpec: true,
  id: true,
  name: true,
  slug: true,
  shortDescription: true,
  basePrice: true,
  compareAtPrice: true,
  discount: true,
  kitType: true,
  ringCount: true,
  isFeatured: true,
  isBestSeller: true,
  isNewArrival: true,
  metalType: true,
  metalKarat: true,
  metalPurity: true,
  metalNetWeight: true,
  totalMetalWeight: true,
  makingChargeValue: true,
  wastagePercent: true,
  isHallmarked: true,
  stoneType: true,
  category: { select: { name: true, slug: true } },
  images: PRIMARY_IMAGE_CARD,
  _count: { select: { components: true } },
};

const SORTS: Record<string, Prisma.ProductKitOrderByWithRelationInput> = {
  oldest: { createdAt: "asc" },
  "price-asc": { basePrice: "asc" },
  "price-desc": { basePrice: "desc" },
  "name-asc": { name: "asc" },
  "name-desc": { name: "desc" },
  "ring-count-asc": { ringCount: "asc" },
  "ring-count-desc": { ringCount: "desc" },
};

async function listWhere(q: KitListQuery): Promise<Prisma.ProductKitWhereInput> {
  const where: Prisma.ProductKitWhereInput = {};
  const isActive = q.isActive ?? "true";
  if (isActive === "true") where.isActive = true;
  if (isActive === "false") where.isActive = false;

  if (q.search) {
    const term = { contains: q.search.trim(), mode: "insensitive" as const };
    where.OR = [{ name: term }, { brand: term }, { metalType: term }, { stoneType: term }, { shortDescription: term }];
  }

  if (q.kitType) where.kitType = q.kitType as Prisma.ProductKitWhereInput["kitType"];
  if (q.metalType) where.metalType = q.metalType;
  if (q.metalPurity) where.metalPurity = q.metalPurity;
  if (q.occasion) where.occasion = q.occasion;
  if (q.brand) where.brand = q.brand;
  if (q.ringCount) where.ringCount = parseInt(q.ringCount);

  if (q.category) {
    const cat = await prisma.category.findUnique({ where: { slug: q.category }, select: { id: true } });
    if (cat) where.categoryId = cat.id;
  }
  if (q.collection) where.collections = { some: { collection: { slug: q.collection } } };

  if (q.minPrice || q.maxPrice) {
    where.basePrice = {
      ...(q.minPrice && { gte: parseFloat(q.minPrice) }),
      ...(q.maxPrice && { lte: parseFloat(q.maxPrice) }),
    };
  }

  if (q.isFeatured === "true") where.isFeatured = true;
  if (q.isBestSeller === "true") where.isBestSeller = true;
  if (q.isNewArrival === "true") where.isNewArrival = true;
  if (q.isCustomizable === "true") where.isCustomizable = true;
  return where;
}

export const kitRepository = {
  /** One page of the set listing and the total that matches the filters. */
  listPage: async (q: KitListQuery, skip: number, take: number) => {
    const where = await listWhere(q);
    const orderBy = SORTS[q.sort ?? ""] ?? { createdAt: "desc" };
    return Promise.all([prisma.productKit.count({ where }), prisma.productKit.findMany({ where, orderBy, skip, take, select: LIST_SELECT })]);
  },

  /** Storefront detail page. */
  findBySlug: (slug: string) =>
    prisma.productKit.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: ALL_IMAGES,
        collections: { include: { collection: { select: { id: true, name: true, slug: true } } } },
        stones: SET_LEVEL_STONES,
        components: {
          orderBy: COMPONENT_ORDER,
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                shortDescription: true,
                basePrice: true,
                metalType: true,
                metalPurity: true,
                stoneType: true,
                images: PRIMARY_IMAGE_URL,
              },
            },
            variant: { select: { id: true, sku: true, price: true, size: true, stockQuantity: true } },
            stones: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    }),

  /** Admin editor. */
  findForEditor: (id: string) =>
    prisma.productKit.findUnique({
      where: { id },
      include: {
        category: true,
        images: ALL_IMAGES,
        collections: { include: { collection: true } },
        stones: SET_LEVEL_STONES,
        components: {
          orderBy: COMPONENT_ORDER,
          include: {
            product: { select: { id: true, name: true, slug: true, basePrice: true, images: PRIMARY_IMAGE_URL } },
            variant: { select: { id: true, sku: true, price: true, size: true } },
            stones: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
    }),

  /** Active sets carrying a homepage flag, newest first. */
  flagged: (flag: "isFeatured" | "isNewArrival" | "isBestSeller", take: number) =>
    prisma.productKit.findMany({ where: { [flag]: true, isActive: true }, take, orderBy: { createdAt: "desc" }, select: RAIL_SELECT }),

  findById: (id: string) => prisma.productKit.findUnique({ where: { id } }),
  findWithImageIds: (id: string) => prisma.productKit.findUnique({ where: { id }, include: { images: { select: { publicId: true } } } }),
  setActive: (id: string, isActive: boolean) => prisma.productKit.update({ where: { id }, data: { isActive } }),
  remove: (id: string) => prisma.productKit.delete({ where: { id } }),

  // ---- saving from the set form
  /** Live store categories, to find the one a set type is shown under. */
  storeCategories: () => prisma.category.findMany({ where: { isActive: true }, select: { id: true, slug: true, name: true } }),
  uniqueSlug: (name: string, currentId: string | null) => generateUniqueSlug(name, prisma.productKit, currentId),

  /** Creates or updates the set with its gallery and collections, in one transaction. */
  saveFromSpec: (input: { id: string | null; fields: Prisma.ProductKitUncheckedCreateInput; images: GalleryImage[]; collectionIds: string[] }) =>
    prisma.$transaction(async (tx) => {
      const { id, fields, images, collectionIds } = input;
      const k = id ? await tx.productKit.update({ where: { id }, data: fields }) : await tx.productKit.create({ data: fields });
      await tx.kitImage.deleteMany({ where: { kitId: k.id } });
      if (images.length) {
        await tx.kitImage.createMany({
          data: images.map((img, i) => ({
            kitId: k.id,
            url: img.url,
            publicId: img.publicId || null,
            altText: img.altText,
            sortOrder: i,
            isPrimary: img.isPrimary ?? i === 0,
          })),
        });
      }
      await tx.kitCollection.deleteMany({ where: { kitId: k.id } });
      if (collectionIds.length) await tx.kitCollection.createMany({ data: collectionIds.map((cid) => ({ kitId: k.id, collectionId: cid })) });
      return tx.productKit.findUnique({ where: { id: k.id }, include: { images: { orderBy: { sortOrder: "asc" } }, collections: true } });
    }),
};
