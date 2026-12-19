// Stock rows (one per product variant). Removed variants (isActive=false) are not stock
// anyone can buy, so lists leave them out.
import prisma from "../config/database.js";
import { MADE_TO_ORDER_STOCK } from "@luxe/shared/catalogue";

export interface InventoryFilter {
  search?: string;
  filter?: string;
  lowIds: string[];
}

const BASE = { productVariant: { isActive: true } };

function whereOf({ search, filter, lowIds }: InventoryFilter) {
  const where: Record<string, unknown> = { ...BASE };
  if (search) {
    where.OR = [
      { productVariant: { sku: { contains: search, mode: "insensitive" } } },
      { productVariant: { product: { name: { contains: search, mode: "insensitive" } } } },
    ];
  }
  // "low" = at or below each item's own alert level
  if (filter === "low") where.id = { in: lowIds };
  else if (filter === "out") where.stockQuantity = 0;
  else if (filter === "healthy") Object.assign(where, { stockQuantity: { gt: 0 }, id: { notIn: lowIds } });
  return where;
}

export const inventoryRepository = {
  async page(f: InventoryFilter, skip: number, take: number) {
    const where = whereOf(f);
    const [rows, total, healthy, out] = await Promise.all([
      prisma.inventory.findMany({
        where,
        include: { productVariant: { include: { product: { select: { id: true, name: true, slug: true } } } } },
        orderBy: { stockQuantity: "asc" },
        skip,
        take,
      }),
      prisma.inventory.count({ where }),
      prisma.inventory.count({ where: { ...BASE, stockQuantity: { gt: 0 }, id: { notIn: f.lowIds } } }),
      prisma.inventory.count({ where: { ...BASE, stockQuantity: 0 } }),
    ]);
    return { rows, total, healthy, low: f.lowIds.length, out };
  },

  exists: async (id: string) => (await prisma.inventory.count({ where: { id } })) > 0,

  /** A manual change from Admin → Inventory; a stock change is written to the StockMove ledger. */
  update: (id: string, data: { stockQuantity?: number; lowStockThreshold?: number }, staffId: string | null = null) =>
    prisma.$transaction(async (tx) => {
      const before = await tx.inventory.findUniqueOrThrow({ where: { id } });
      const row = await tx.inventory.update({ where: { id }, data });
      if (data.stockQuantity !== undefined && data.stockQuantity !== before.stockQuantity) {
        await tx.stockMove.create({
          data: {
            variantId: before.productVariantId,
            quantity: data.stockQuantity - before.stockQuantity,
            reason: "ADJUST",
            madeToOrder: data.stockQuantity >= MADE_TO_ORDER_STOCK || before.stockQuantity >= MADE_TO_ORDER_STOCK,
            createdById: staffId,
          },
        });
      }
      return row;
    }),

  /** Ids of active items that are in stock but at or below their own alert level. */
  lowStockIds: async () => {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      SELECT i.id FROM "Inventory" i JOIN "ProductVariant" v ON v.id = i."productVariantId"
      WHERE v."isActive" = true AND i."stockQuantity" > 0 AND i."stockQuantity" <= i."lowStockThreshold"`;
    return rows.map((r) => r.id);
  },

  /** Stock rows for these variants, with SKU and product name (for the low-stock email). */
  forVariants: (variantIds: string[]) =>
    prisma.inventory.findMany({
      where: { productVariantId: { in: variantIds } },
      include: { productVariant: { select: { sku: true, product: { select: { name: true } } } } },
    }),

  /** Every active item, by product name then SKU (for the CSV / Excel export). */
  forExport: () =>
    prisma.inventory.findMany({
      where: BASE,
      include: { productVariant: { include: { product: { select: { name: true } } } } },
      orderBy: [{ productVariant: { product: { name: "asc" } } }, { productVariant: { sku: "asc" } }],
    }),

  /** Stock rows whose SKU is in the list (case ignored), for the CSV import. */
  bySkus: (skus: string[]) =>
    prisma.inventory.findMany({
      where: { productVariant: { sku: { in: skus, mode: "insensitive" } } },
      include: { productVariant: { select: { sku: true, isActive: true, product: { select: { name: true } } } } },
    }),

  /** Applies all stock / alert-level changes from an import in one transaction, each stock change written to the ledger. */
  applyLevels: (
    changes: { id: string; variantId: string; fromStock: number; stockQuantity: number; lowStockThreshold: number }[],
    staffId: string | null = null,
  ) =>
    prisma.$transaction(async (tx) => {
      for (const c of changes) {
        await tx.inventory.update({ where: { id: c.id }, data: { stockQuantity: c.stockQuantity, lowStockThreshold: c.lowStockThreshold } });
        if (c.stockQuantity !== c.fromStock) {
          await tx.stockMove.create({
            data: {
              variantId: c.variantId,
              quantity: c.stockQuantity - c.fromStock,
              reason: "IMPORT",
              madeToOrder: c.stockQuantity >= MADE_TO_ORDER_STOCK || c.fromStock >= MADE_TO_ORDER_STOCK,
              createdById: staffId,
            },
          });
        }
      }
    }),
};
