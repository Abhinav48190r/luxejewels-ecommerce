// Products: storefront listing, filters, detail page, homepage rails and admin status changes.
import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";
import { generateUniqueSlug } from "../utils/slug.js";
import type { GalleryImage } from "@luxe/shared/images";
import { MADE_TO_ORDER_STOCK, readyPieces, stockState, type SellMode, type StockState } from "@luxe/shared/catalogue";
import { conflict } from "../lib/errors.ts";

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
  /** stock a variant starts with; an existing one keeps its own count unless `readyChange` or the mode changes it */
  stock: number;
  /** pieces added or removed in the form since it was opened */
  readyChange: number;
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
  /** Stone type ids from the Master Panel (lgd, nd, emer…): offered as a choice or set as a fixed stone. */
  stone?: string;
  occasion?: string;
  /** "true": at least one variant is in stock now (not made to order). */
  readyToShip?: string;
}

/** One page of the listing: `nextCursor` is the id to pass as `cursor` for the next page (null on the last). */
export interface ListPage<T> {
  total: number;
  items: T[];
  nextCursor: string | null;
}

const LIVE = { isActive: true };
const PRIMARY_IMAGE_CARD = { where: { isPrimary: true }, take: 1, select: { url: true, altText: true } };
const PRIMARY_IMAGE_URL = { where: { isPrimary: true }, take: 1, select: { url: true } };
// the SKU breaks price ties, so the same variant shows every time
const CHEAPEST_VARIANT = { where: { isActive: true }, take: 1, orderBy: [{ price: "asc" as const }, { sku: "asc" as const }] };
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

// LIKE pattern for a literal substring
const likeText = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

/**
 * Product ids matching a search, best match first (at most 200).
 * Every word must match: full-text over name, category, metal, stone, occasion, brand and
 * short description, or (for typos) trigram similarity to the name and category.
 * A name or SKU substring of the whole query always matches.
 */
async function searchIds(term: string): Promise<string[]> {
  const q = term.trim().slice(0, 100);
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean).slice(0, 6);
  const like = likeText(q);
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    WITH doc AS (
      SELECT p.id, p.name, concat_ws(' ', p.name, c.name) AS label,
        to_tsvector('english', concat_ws(' ', p.name, c.name, p."metalType", p."stoneType", p.occasion, p.brand, p."shortDescription")) AS v
      FROM "Product" p LEFT JOIN "Category" c ON c.id = p."categoryId"
    )
    SELECT d.id
    FROM doc d, websearch_to_tsquery('english', ${q}) tq
    WHERE (
        -- at least one word that full-text can use ("the", "for" alone match nothing)
        EXISTS (SELECT 1 FROM unnest(${words}::text[]) AS w WHERE numnode(plainto_tsquery('english', w)) > 0)
        AND NOT EXISTS (
        SELECT 1 FROM unnest(${words}::text[]) AS w
        WHERE numnode(plainto_tsquery('english', w)) > 0
          AND NOT (d.v @@ plainto_tsquery('english', w) OR strict_word_similarity(w, d.label) >= 0.45)
        )
      )
       OR d.name ILIKE ${like}
       OR EXISTS (SELECT 1 FROM "ProductVariant" pv WHERE pv."productId" = d.id AND pv.sku ILIKE ${like})
    ORDER BY ts_rank(d.v, tq) + strict_word_similarity(${q}, d.name) DESC, d.name ASC
    LIMIT 200`;
  return rows.map((r) => r.id);
}

async function listWhere(q: ProductListQuery): Promise<{ where: Prisma.ProductWhereInput; ranked: string[] | null }> {
  const where: Prisma.ProductWhereInput = {};
  const and: Prisma.ProductWhereInput[] = [];
  let ranked: string[] | null = null;
  const isActive = q.isActive ?? "true";
  if (isActive === "true") where.isActive = true;
  if (isActive === "false") where.isActive = false;

  if (q.search?.trim()) {
    ranked = await searchIds(q.search);
    where.id = { in: ranked };
  }

  const cats = list(q.category);
  if (cats.length) {
    // a plain category lists its own products; a rule category (for / occasion) lists every product
    // that matches the rule, inside its parent category when it has one
    const found = await prisma.category.findMany({ where: { slug: { in: cats } }, select: { id: true, parentId: true, gender: true, occasion: true } });
    and.push({
      OR: found.length ? found.flatMap((c): Prisma.ProductWhereInput[] => {
        if (!c.gender && !c.occasion) return [{ categoryId: c.id }];
        const rule: Prisma.ProductWhereInput[] = [];
        if (c.parentId) rule.push({ categoryId: c.parentId });
        if (c.gender) rule.push({ OR: [{ pricingSpec: { path: ["gender"], array_contains: [c.gender] } }, { gender: c.gender }] });
        if (c.occasion) rule.push({ OR: [{ pricingSpec: { path: ["occasions"], array_contains: [c.occasion] } }, { occasion: c.occasion }] });
        return [{ categoryId: c.id }, { AND: rule }];
      }) : [{ id: "-" }],
    });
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
  if (q.stoneType) where.stoneType = q.stoneType;
  if (q.certification) where.certification = q.certification;
  if (q.isFeatured === "true") where.isFeatured = true;
  if (q.isBestSeller === "true") where.isBestSeller = true;
  if (q.isNewArrival === "true") where.isNewArrival = true;

  const stones = list(q.stone);
  if (stones.length) {
    and.push({
      OR: stones.flatMap((st): Prisma.ProductWhereInput[] => st === "nd" ? [
        { AND: [{ pricingSpec: { path: ["stones", "has"], equals: true } }, { pricingSpec: { path: ["stones", "natural", "on"], equals: true } }] },
      ] : [
        { AND: [{ pricingSpec: { path: ["stones", "has"], equals: true } }, { pricingSpec: { path: ["stones", "offer", st, "on"], equals: true } }] },
        { AND: [{ pricingSpec: { path: ["stones", "has"], equals: true } }, { pricingSpec: { path: ["stones", "groups"], array_contains: [{ st, price: "fixed" }] } }] },
      ]),
    });
  }
  const occasions = list(q.occasion);
  if (occasions.length) {
    and.push({ OR: [...occasions.map((o) => ({ pricingSpec: { path: ["occasions"], array_contains: [o] } })), { occasion: { in: occasions } }] });
  }
  const genders = list(q.gender);
  if (genders.length) {
    and.push({ OR: [...genders.map((g) => ({ pricingSpec: { path: ["gender"], array_contains: [g] } })), { gender: { in: genders } }] });
  }
  if (q.readyToShip === "true") {
    and.push({ variants: { some: { isActive: true, inventory: { stockQuantity: { gt: 0, lt: MADE_TO_ORDER_STOCK } } } } });
  }
  if (and.length) where.AND = and;
  return { where, ranked };
}

type VariantFacet = "metalType" | "metalPurity" | "metalColor";

export const productRepository = {
  /**
   * For listing cards: "ready" when a live variant has real stock, "made-to-order" when one can be
   * made on request, otherwise "out".
   */
  stockStates: async (ids: string[]): Promise<Record<string, StockState>> => {
    if (!ids.length) return {};
    const rows = await prisma.productVariant.findMany({
      where: { productId: { in: ids }, isActive: true },
      select: { productId: true, madeToOrder: true, inventory: { select: { stockQuantity: true } } },
    });
    const out: Record<string, StockState> = Object.fromEntries(ids.map((id) => [id, "out" as StockState]));
    for (const r of rows) {
      const state = stockState({ stockQuantity: r.inventory?.stockQuantity ?? 0, madeToOrder: r.madeToOrder });
      if (state === "ready" || (state === "made-to-order" && out[r.productId] !== "ready")) out[r.productId] = state;
    }
    return out;
  },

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
    const [categories, metals, purities, colours, price] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        select: { slug: true, name: true, gender: true, occasion: true, _count: { select: { products: { where: LIVE } } } },
        orderBy: { name: "asc" },
      }),
      distinct("metalType"),
      distinct("metalPurity"),
      distinct("metalColor"),
      prisma.product.aggregate({ where: LIVE, _min: { basePrice: true }, _max: { basePrice: true } }),
    ]);
    return { categories, metals, purities, colours, price };
  },

  /** How many live products the listing would show for these filters (facet counts use the same rules as the filter). */
  countMatching: async (q: ProductListQuery) => prisma.product.count({ where: (await listWhere({ ...q, isActive: "true" })).where }),

  /** Live products per occasion, from the form's occasion list and the older single occasion column. */
  occasionCounts: () =>
    prisma.$queryRaw<{ occasion: string; count: bigint }[]>`
      SELECT o AS occasion, count(DISTINCT p.id) AS count
      FROM "Product" p,
        LATERAL (
          SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(p."pricingSpec"->'occasions') = 'array' THEN p."pricingSpec"->'occasions' ELSE '[]'::jsonb END)
          UNION SELECT p.occasion WHERE p.occasion IS NOT NULL
        ) AS t(o)
      WHERE p."isActive" = true
      GROUP BY o`,

  /** Live products per "For" value, counting every value chosen in the form. */
  genderCounts: () =>
    prisma.$queryRaw<{ gender: string; count: bigint }[]>`
      SELECT g AS gender, count(DISTINCT p.id) AS count
      FROM "Product" p,
        LATERAL (
          SELECT jsonb_array_elements_text(CASE WHEN jsonb_typeof(p."pricingSpec"->'gender') = 'array' THEN p."pricingSpec"->'gender' ELSE '[]'::jsonb END)
          UNION SELECT p.gender WHERE p.gender IS NOT NULL
        ) AS t(g)
      WHERE p."isActive" = true
      GROUP BY g`,

  /** How many live products have an active variant with this value. */
  countWithVariant: (field: VariantFacet, value: string) =>
    prisma.product.count({ where: { ...LIVE, variants: { some: { isActive: true, [field]: value } } } }),

  /**
   * One page of the product listing. Pass `cursor` (the previous page's last id) for the
   * next page, or `skip` for numbered pages. A search without a sort is ordered by best match.
   */
  listPage: async (q: ProductListQuery, skip: number, take: number, cursor?: string | null) => {
    const { where, ranked } = await listWhere(q);

    if (ranked && !SORTS[q.sort ?? ""]) {
      const matching = new Set((await prisma.product.findMany({ where, select: { id: true } })).map((r) => r.id));
      const ids = ranked.filter((id) => matching.has(id));
      const start = cursor ? ids.indexOf(cursor) + 1 : skip;
      const pageIds = start > 0 || !cursor ? ids.slice(start, start + take) : [];
      const rows = await prisma.product.findMany({ where: { id: { in: pageIds } }, select: LIST_SELECT });
      const byId = new Map(rows.map((r) => [r.id, r]));
      const items = pageIds.flatMap((id) => byId.get(id) ?? []);
      return { total: ids.length, items, nextCursor: start + take < ids.length ? (pageIds.at(-1) ?? null) : null };
    }

    // the id breaks ties, so pages never repeat or skip a product
    const orderBy = [SORTS[q.sort ?? ""] ?? { createdAt: "desc" as const }, { id: "asc" as const }];
    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({ where, orderBy, take: take + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : { skip }), select: LIST_SELECT }),
    ]);
    const items = rows.slice(0, take);
    return { total, items, nextCursor: rows.length > take ? (items.at(-1)?.id ?? null) : null };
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
  /** Of these image files, the ones no product uses any more (a duplicated product shares its photos). */
  unusedImageIds: async (publicIds: string[]) => {
    if (!publicIds.length) return [];
    const used = await prisma.productImage.findMany({ where: { publicId: { in: publicIds } }, select: { publicId: true } });
    return publicIds.filter((pid) => !used.some((u) => u.publicId === pid));
  },

  // ---- saving from the 6-step form
  categoryExists: async (id: string) => !!(await prisma.category.findUnique({ where: { id }, select: { id: true } })),
  /** Live store categories, to find the one a jewellery type is shown under. */
  storeCategories: () => prisma.category.findMany({ where: { isActive: true }, select: { id: true, slug: true, name: true, gender: true, occasion: true } }),
  uniqueSlug: (name: string, currentId: string | null) => generateUniqueSlug(name, prisma.product, currentId),
  /** SKUs from the list already used by another product. */
  skusTakenElsewhere: (skus: string[], productId: string | null) =>
    prisma.productVariant.findMany({ where: { sku: { in: skus }, ...(productId ? { NOT: { productId } } : {}) }, select: { sku: true } }),

  /**
   * Creates or updates the product with its variants (upserted by SKU, never hard-deleted because
   * orders and bags point at them; ones no longer offered are switched off), stock rows, gallery
   * and collections, in one transaction.
   *
   * Stock belongs to Inventory: a save leaves the count alone, so pieces sold since the form was
   * opened stay sold. It moves only by `readyChange`, or when `sellMode` changes how the piece is
   * sold; each move is written to the ledger. Without a `sellMode` existing stock is not touched.
   */
  saveFromSpec: (input: {
    id: string | null;
    fields: Prisma.ProductUncheckedCreateInput;
    rows: SpecVariantRow[];
    images: GalleryImage[];
    collectionIds: string[];
    sellMode: SellMode | null;
    staffId: string | null;
  }) =>
    prisma.$transaction(
      async (tx) => {
        const { id, fields, rows, images, collectionIds, sellMode, staffId } = input;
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
          ...(sellMode ? { madeToOrder: false } : {}),
        });
        // new variants in one batch (a ring can have 50+ metal x colour x size variants)
        const fresh = rows.filter((r) => !current.some((c) => c.sku === r.sku));
        if (fresh.length) {
          await tx.productVariant.createMany({ data: fresh.map((r) => ({ productId: p.id, sku: r.sku, stockQuantity: r.stock, ...dataOf(r) })) });
          const made = await tx.productVariant.findMany({ where: { productId: p.id, sku: { in: fresh.map((r) => r.sku) } }, select: { id: true, sku: true } });
          await tx.inventory.createMany({
            data: made.map((v) => ({ productVariantId: v.id, stockQuantity: fresh.find((r) => r.sku === v.sku)!.stock, lowStockThreshold: 5 })),
          });
        }
        for (const r of rows) {
          const ex = current.find((c) => c.sku === r.sku);
          if (!ex) continue;
          await tx.productVariant.update({ where: { id: ex.id }, data: dataOf(r) });
          if (!ex.inventory) {
            await tx.inventory.create({ data: { productVariantId: ex.id, stockQuantity: r.stock } });
            continue;
          }
          if (!sellMode) continue;
          const now = ex.inventory.stockQuantity;
          const next = sellMode === "mto" ? Math.max(now, MADE_TO_ORDER_STOCK) : Math.max(0, readyPieces(ex.inventory) + r.readyChange);
          if (next === now) continue;
          // only if no order took a piece in this same moment
          const moved = await tx.inventory.updateMany({ where: { id: ex.inventory.id, stockQuantity: now }, data: { stockQuantity: next } });
          if (moved.count === 0) throw conflict("Stock of this product changed while you were saving. Please save again.", { code: "STOCK_CHANGED" });
          await tx.stockMove.create({
            data: { variantId: ex.id, quantity: next - now, reason: "ADJUST", note: "Product form", madeToOrder: next >= MADE_TO_ORDER_STOCK || now >= MADE_TO_ORDER_STOCK, createdById: staffId },
          });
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
              altText: img.altText,
              sortOrder: i,
              isPrimary: img.isPrimary ?? i === 0,
            })),
          });
        }
        await tx.productCollection.deleteMany({ where: { productId: p.id } });
        if (collectionIds.length) await tx.productCollection.createMany({ data: collectionIds.map((cid) => ({ productId: p.id, collectionId: cid })) });

        return tx.product.findUnique({
          where: { id: p.id },
          include: { images: { orderBy: { sortOrder: "asc" } }, collections: true, variants: { include: { inventory: true } }, category: true },
        });
      },
      { timeout: 60000, maxWait: 10000 }, // remote DB + many variants: the 5 s default is too short
    ),
};
