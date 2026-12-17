// Products: storefront listing, filters, detail page, homepage rails and admin status changes.
import type { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";

/** One engine-priced variant row, as the 6-step product form saves it. */
export interface SpecVariantRow {
  sku: string;
  price: number;
  size: string | null;
  metalType: string;
  metalPurity: string;
  metalColor: string;
  metalNetWeight: number | null;
  weight: number | null;
  isActive: boolean;
  stock: number;
}

export interface GalleryImage {
  url: string;
  publicId?: string | null;
  altText?: string | null;
  isPrimary?: boolean;
}

export type ProductFlags = Partial<Record<"isActive" | "isFeatured" | "isBestSeller" | "isNewArrival", boolean>>;

/** Query-string filters for the product listing. Most take one value or a comma list. */
export interface ProductListQuery {
  search?: string;
  category?: string;
  collection?: string;
  minPrice?: string;
  maxPrice?: string;
  metalType?: string;
  metalPurity?: string;
  metalColor?: string;
  stoneType?: string;
  gender?: string;
  size?: string;
  certification?: string;
  isFeatured?: string;
  isBestSeller?: string;
  isNewArrival?: string;
  isActive?: string;
  sort?: string;
}

const LIVE = { isActive: true };
const PRIMARY_IMAGE_CARD = { where: { isPrimary: true }, take: 1, select: { url: true, altText: true } };
const PRIMARY_IMAGE_URL = { where: { isPrimary: true }, take: 1, select: { url: true } };
const CHEAPEST_VARIANT = { where: { isActive: true }, take: 1, orderBy: { price: "asc" as const } };
const RATINGS = { select: { rating: true } };

const LIST_SELECT = {
  id: true,
  name: true,
  slug: true,
  shortDescription: true,
  basePrice: true,
  compareAtPrice: true,
  discount: true,
  isActive: true,
  isFeatured: true,
  isBestSeller: true,
  isNewArrival: true,
  metalType: true,
  metalPurity: true,
  metalKarat: true,
  metalNetWeight: true,
  metalWeight: true,
  weight: true,
  stoneWeight: true,
  otherWeight: true,
  grossWeight: true,
  makingChargeModel: true,
  makingChargeValue: true,
  makingChargeMin: true,
  makingChargeMax: true,
  wastagePercent: true,
  isHallmarked: true,
  stoneType: true,
  gender: true,
  category: { select: { id: true, name: true, slug: true } },
  images: PRIMARY_IMAGE_CARD,
  variants: {
    ...CHEAPEST_VARIANT,
    select: {
      id: true,
      sku: true,
      price: true,
      stockQuantity: true,
      size: true,
      imageUrl: true,
      metalNetWeight: true,
      weight: true,
      stoneWeight: true,
      otherWeight: true,
      grossWeight: true,
      makingChargeValue: true,
      wastagePercent: true,
      makingChargeModel: true,
      makingChargeMin: true,
      makingChargeMax: true,
    },
  },
  reviews: RATINGS,
  _count: { select: { reviews: true, variants: { where: { isActive: true } } } },
};

const RAIL_SELECT = {
  id: true,
  name: true,
  slug: true,
  basePrice: true,
  compareAtPrice: true,
  discount: true,
  isNewArrival: true,
  isBestSeller: true,
  isFeatured: true,
  metalType: true,
  metalKarat: true,
  metalPurity: true,
  metalNetWeight: true,
  metalWeight: true,
  weight: true,
  stoneWeight: true,
  otherWeight: true,
  makingChargeModel: true,
  makingChargeValue: true,
  wastagePercent: true,
  isHallmarked: true,
  stoneType: true,
  category: { select: { name: true, slug: true } },
  images: PRIMARY_IMAGE_CARD,
  variants: {
    ...CHEAPEST_VARIANT,
    select: {
      id: true,
      sku: true,
      price: true,
      imageUrl: true,
      metalNetWeight: true,
      weight: true,
      makingChargeValue: true,
      wastagePercent: true,
      makingChargeModel: true,
      makingChargeMin: true,
      makingChargeMax: true,
    },
  },
  reviews: RATINGS,
  _count: { select: { reviews: true } },
};

const LOOK_SELECT = {
  id: true,
  name: true,
  slug: true,
  basePrice: true,
  compareAtPrice: true,
  discount: true,
  isNewArrival: true,
  isBestSeller: true,
  categoryId: true,
  category: { select: { name: true, slug: true } },
  images: PRIMARY_IMAGE_URL,
};

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput> = {
  oldest: { createdAt: "asc" },
  "price-asc": { basePrice: "asc" },
  "price-desc": { basePrice: "desc" },
  "name-asc": { name: "asc" },
  "name-desc": { name: "desc" },
  popularity: { orderItems: { _count: "desc" } },
  rating: { reviews: { _count: "desc" } },
};

// one value or a comma list ("rings,earrings"): any of them matches
const list = (v?: string) => (v ? String(v).split(",").map((x) => x.trim()).filter(Boolean) : []);

async function listWhere(q: ProductListQuery): Promise<Prisma.ProductWhereInput> {
  const where: Prisma.ProductWhereInput = {};
  const isActive = q.isActive ?? "true";
  if (isActive === "true") where.isActive = true;
  if (isActive === "false") where.isActive = false;

  if (q.search) {
    const term = { contains: q.search.trim(), mode: "insensitive" as const };
    where.OR = [
      { name: term },
      { brand: term },
      { metalType: term },
      { stoneType: term },
      { shortDescription: term },
      { variants: { some: { sku: term } } },
    ];
  }

  const cats = list(q.category);
  if (cats.length) {
    const found = await prisma.category.findMany({ where: { slug: { in: cats } }, select: { id: true } });
    where.categoryId = { in: found.map((c) => c.id) };
  }

  const cols = list(q.collection);
  if (cols.length) where.collections = { some: { collection: { slug: { in: cols } } } };

  if (q.minPrice || q.maxPrice) {
    where.basePrice = {
      ...(q.minPrice && { gte: parseFloat(q.minPrice) }),
      ...(q.maxPrice && { lte: parseFloat(q.maxPrice) }),
    };
  }

  // metal / purity / colour / size are offered per variant: one variant must have all the chosen ones
  const variantWhere: Prisma.ProductVariantWhereInput = {};
  if (list(q.metalType).length) variantWhere.metalType = { in: list(q.metalType) };
  if (list(q.metalPurity).length) variantWhere.metalPurity = { in: list(q.metalPurity) };
  if (list(q.metalColor).length) variantWhere.metalColor = { in: list(q.metalColor) };
  if (list(q.size).length) variantWhere.size = { in: list(q.size) };
  if (Object.keys(variantWhere).length) where.variants = { some: { isActive: true, ...variantWhere } };
  if (list(q.gender).length) where.gender = { in: list(q.gender) as NonNullable<Prisma.ProductWhereInput["gender"]> } as Prisma.ProductWhereInput["gender"];
  if (q.stoneType) where.stoneType = q.stoneType;
  if (q.certification) where.certification = q.certification;
  if (q.isFeatured === "true") where.isFeatured = true;
  if (q.isBestSeller === "true") where.isBestSeller = true;
  if (q.isNewArrival === "true") where.isNewArrival = true;
  return where;
}

type VariantFacet = "metalType" | "metalPurity" | "metalColor";

export const productRepository = {
  findSpec: (id: string) => prisma.product.findUnique({ where: { id }, select: { id: true, pricingSpec: true } }),
  updateFlags: (id: string, data: ProductFlags) => prisma.product.update({ where: { id }, data }),

  /** Raw numbers behind the shop sidebar filters (live products only). */
  facets: async () => {
    const distinct = async (field: VariantFacet) =>
      (
        await prisma.productVariant.findMany({
          where: { isActive: true, product: LIVE, [field]: { not: null } },
          distinct: [field],
          select: { metalType: true, metalPurity: true, metalColor: true },
        })
      ).map((r) => r[field] as string);
    const [categories, metals, purities, colours, genders, price] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        select: { slug: true, name: true, _count: { select: { products: { where: LIVE } } } },
        orderBy: { name: "asc" },
      }),
      distinct("metalType"),
      distinct("metalPurity"),
      distinct("metalColor"),
      prisma.product.groupBy({ by: ["gender"], where: { ...LIVE, gender: { not: null } }, _count: { _all: true } }),
      prisma.product.aggregate({ where: LIVE, _min: { basePrice: true }, _max: { basePrice: true } }),
    ]);
    return { categories, metals, purities, colours, genders, price };
  },

  /** How many live products have an active variant with this value. */
  countWithVariant: (field: VariantFacet, value: string) =>
    prisma.product.count({ where: { ...LIVE, variants: { some: { isActive: true, [field]: value } } } }),

  /** One page of the product listing and the total that matches the filters. */
  listPage: async (q: ProductListQuery, skip: number, take: number) => {
    const where = await listWhere(q);
    const orderBy = SORTS[q.sort ?? ""] ?? { createdAt: "desc" };
    return Promise.all([prisma.product.count({ where }), prisma.product.findMany({ where, orderBy, skip, take, select: LIST_SELECT })]);
  },

  /** Storefront detail page. */
  findBySlug: (slug: string) =>
    prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          select: { id: true, url: true, altText: true, isPrimary: true, sortOrder: true },
        },
        variants: {
          where: { isActive: true },
          include: { inventory: { select: { stockQuantity: true, soldQuantity: true } } },
          orderBy: { price: "asc" },
        },
        stones: { orderBy: { sortOrder: "asc" } },
        collections: { include: { collection: { select: { id: true, name: true, slug: true } } } },
        jewelleryType: true,
        productStyle: true,
        karigar: true,
        returnPolicy: true,
        materialColor: true,
        reviews: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: { id: true, rating: true, title: true, comment: true, verifiedPurchase: true, createdAt: true, user: { select: { id: true, name: true } } },
        },
        _count: { select: { reviews: true } },
      },
    }),

  /** Up to 4 other live products from the same category. */
  related: (categoryId: string, excludeId: string) =>
    prisma.product.findMany({
      where: { categoryId, id: { not: excludeId }, isActive: true },
      take: 4,
      select: {
        id: true,
        name: true,
        slug: true,
        basePrice: true,
        compareAtPrice: true,
        discount: true,
        isNewArrival: true,
        isBestSeller: true,
        category: { select: { name: true, slug: true } },
        images: PRIMARY_IMAGE_URL,
        variants: CHEAPEST_VARIANT,
        reviews: RATINGS,
        _count: { select: { reviews: true } },
      },
    }),

  /**
   * "Complete the look" candidates from other categories (those sharing a collection first, then
   * best sellers / featured), plus up to 3 live sets that contain the product.
   */
  lookAndSets: async (productId: string, categoryId: string) => {
    const colIds = (await prisma.productCollection.findMany({ where: { productId }, select: { collectionId: true } })).map((c) => c.collectionId);
    const base: Prisma.ProductWhereInput = { isActive: true, NOT: { categoryId } };
    const [sameCollection, popular, inSets] = await Promise.all([
      colIds.length
        ? prisma.product.findMany({ where: { ...base, collections: { some: { collectionId: { in: colIds } } } }, take: 12, select: LOOK_SELECT })
        : [],
      prisma.product.findMany({
        where: base,
        orderBy: [{ isBestSeller: "desc" }, { isFeatured: "desc" }, { createdAt: "desc" }],
        take: 12,
        select: LOOK_SELECT,
      }),
      prisma.productKit.findMany({
        where: { isActive: true, components: { some: { productId } } },
        take: 3,
        select: { id: true, name: true, slug: true, basePrice: true, images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } } },
      }),
    ]);
    return { candidates: [...sameCollection, ...popular], inSets };
  },

  /** Admin editor. */
  findForEditor: (id: string) =>
    prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { include: { inventory: true }, orderBy: { price: "asc" } },
        stones: { orderBy: { sortOrder: "asc" } },
        collections: { include: { collection: true } },
        jewelleryType: true,
        productStyle: true,
        karigar: true,
        returnPolicy: true,
        materialColor: true,
      },
    }),

  /** Live products carrying a homepage flag, newest first. */
  flagged: (flag: "isFeatured" | "isNewArrival" | "isBestSeller", take: number) =>
    prisma.product.findMany({ where: { [flag]: true, isActive: true }, take, orderBy: { createdAt: "desc" }, select: RAIL_SELECT }),

  findById: (id: string) => prisma.product.findUnique({ where: { id } }),
  findWithImageIds: (id: string) => prisma.product.findUnique({ where: { id }, include: { images: { select: { publicId: true } } } }),
  remove: (id: string) => prisma.product.delete({ where: { id } }),

  // ---- saving from the 6-step form
  categoryExists: async (id: string) => !!(await prisma.category.findUnique({ where: { id }, select: { id: true } })),
  uniqueSlug: (name: string, currentId: string | null) => generateUniqueSlug(name, prisma.product, currentId),
  /** SKUs from the list already used by another product. */
  skusTakenElsewhere: (skus: string[], productId: string | null) =>
    prisma.productVariant.findMany({ where: { sku: { in: skus }, ...(productId ? { NOT: { productId } } : {}) }, select: { sku: true } }),

  /**
   * Creates or updates the product with its variants (upserted by SKU, never hard-deleted because
   * orders and bags point at them; ones no longer offered are switched off), stock rows, gallery
   * and collections, in one transaction.
   */
  saveFromSpec: (input: {
    id: string | null;
    fields: Prisma.ProductUncheckedCreateInput;
    rows: SpecVariantRow[];
    images: GalleryImage[];
    collectionIds: string[];
    altFallback: string;
  }) =>
    prisma.$transaction(
      async (tx) => {
        const { id, fields, rows, images, collectionIds } = input;
        const p = id ? await tx.product.update({ where: { id }, data: fields }) : await tx.product.create({ data: fields });

        const current = await tx.productVariant.findMany({ where: { productId: p.id }, include: { inventory: true } });
        const dataOf = (r: SpecVariantRow) => ({
          price: r.price,
          size: r.size,
          metalType: r.metalType,
          metalPurity: r.metalPurity,
          metalColor: r.metalColor,
          metalNetWeight: r.metalNetWeight,
          weight: r.weight,
          isActive: r.isActive,
          stockQuantity: r.stock,
        });
        // new variants in one batch (a ring can have 50+ metal x colour x size variants)
        const fresh = rows.filter((r) => !current.some((c) => c.sku === r.sku));
        if (fresh.length) {
          await tx.productVariant.createMany({ data: fresh.map((r) => ({ productId: p.id, sku: r.sku, ...dataOf(r) })) });
          const made = await tx.productVariant.findMany({ where: { productId: p.id, sku: { in: fresh.map((r) => r.sku) } }, select: { id: true, sku: true } });
          await tx.inventory.createMany({
            data: made.map((v) => ({ productVariantId: v.id, stockQuantity: fresh.find((r) => r.sku === v.sku)!.stock, lowStockThreshold: 5 })),
          });
        }
        for (const r of rows) {
          const ex = current.find((c) => c.sku === r.sku);
          if (!ex) continue;
          await tx.productVariant.update({ where: { id: ex.id }, data: dataOf(r) });
          if (ex.inventory) await tx.inventory.update({ where: { id: ex.inventory.id }, data: { stockQuantity: r.stock } });
          else await tx.inventory.create({ data: { productVariantId: ex.id, stockQuantity: r.stock } });
        }
        const keep = new Set(rows.map((r) => r.sku));
        const gone = current.filter((c) => !keep.has(c.sku)).map((c) => c.id);
        if (gone.length) await tx.productVariant.updateMany({ where: { id: { in: gone } }, data: { isActive: false } });

        await tx.productImage.deleteMany({ where: { productId: p.id } });
        if (images.length) {
          await tx.productImage.createMany({
            data: images.map((img, i) => ({
              productId: p.id,
              url: img.url,
              publicId: img.publicId || null,
              altText: img.altText || input.altFallback,
              sortOrder: i,
              isPrimary: img.isPrimary ?? i === 0,
            })),
          });
        }
        await tx.productCollection.deleteMany({ where: { productId: p.id } });
        if (collectionIds.length) await tx.productCollection.createMany({ data: collectionIds.map((cid) => ({ productId: p.id, collectionId: cid })) });

        return tx.product.findUnique({
          where: { id: p.id },
          include: { images: { orderBy: { sortOrder: "asc" } }, collections: true, variants: true, category: true },
        });
      },
      { timeout: 60000, maxWait: 10000 }, // remote DB + many variants: the 5 s default is too short
    ),
};
