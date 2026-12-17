// The older master tables behind Admin → Masters (jewellery types, metals, colours, making
// charges, styles, stones, shapes, sizes, size-weight factors, occasions, return policies,
// karigars), the product-form dropdowns built from them, and the metal rate history.
import prisma from "../config/database.js";

export const MASTER_TABLES = [
  "jewelleryType",
  "metalMaster",
  "materialColor",
  "makingChargeMaster",
  "productStyle",
  "stoneMaster",
  "stoneShape",
  "sizeMaster",
  "sizeWeightFactor",
  "occasionMaster",
  "returnPolicy",
  "karigar",
] as const;
export type MasterTable = (typeof MASTER_TABLES)[number];

type Row = Record<string, unknown> & { id: string; isActive?: boolean };
type Args = Record<string, unknown>;

// All master tables share the same simple shape, so one loosely typed delegate serves them.
interface TableDelegate {
  findMany(args: Args): Promise<Row[]>;
  findUnique(args: Args): Promise<Row | null>;
  count(args?: Args): Promise<number>;
  create(args: Args): Promise<Row>;
  update(args: Args): Promise<Row>;
  delete(args: Args): Promise<Row>;
}
const table = (name: MasterTable) => (prisma as unknown as Record<MasterTable, TableDelegate>)[name];

export interface MasterListQuery {
  search?: string;
  isActive?: string;
  searchFields: string[];
  orderBy: unknown;
  page?: { skip: number; take: number };
}

export const masterTablesRepository = {
  /** Rows of one table, filtered by active state and a text search over the given fields. */
  list: async (name: MasterTable, q: MasterListQuery) => {
    const where: Args = {};
    if (q.isActive === "true") where.isActive = true;
    if (q.isActive === "false") where.isActive = false;
    if (q.search && q.searchFields.length > 0) {
      where.OR = q.searchFields.map((field) => ({ [field]: { contains: q.search, mode: "insensitive" } }));
    }
    if (q.page) {
      const [items, total] = await Promise.all([
        table(name).findMany({ where, orderBy: q.orderBy, skip: q.page.skip, take: q.page.take }),
        table(name).count({ where }),
      ]);
      return { items, total };
    }
    const items = await table(name).findMany({ where, orderBy: q.orderBy });
    return { items, total: items.length };
  },

  find: (name: MasterTable, id: string) => table(name).findUnique({ where: { id } }),
  create: (name: MasterTable, data: Args) => table(name).create({ data }),
  update: (name: MasterTable, id: string, data: Args) => table(name).update({ where: { id }, data }),
  remove: (name: MasterTable, id: string) => table(name).delete({ where: { id } }),

  /** Row count of every master table. */
  counts: async () => {
    const n = await Promise.all(MASTER_TABLES.map((t) => table(t).count()));
    return Object.fromEntries(MASTER_TABLES.map((t, i) => [t, n[i]])) as Record<MasterTable, number>;
  },

  // ---- metal rate history
  logMetalRate: (entry: { metalMasterId: string; ratePerGram: unknown; marginPerGram: unknown; changedBy: string | null; note: string }) =>
    prisma.metalRateHistory.create({ data: entry as Parameters<typeof prisma.metalRateHistory.create>[0]["data"] }),
  metalRateHistory: (metalMasterId: string) =>
    prisma.metalRateHistory.findMany({ where: { metalMasterId }, orderBy: { changedAt: "desc" }, take: 50 }),

  /** Active rows of every table, trimmed to what the product form's dropdowns need. */
  formOptions: async () => {
    const live = { isActive: true };
    const [jewelleryTypes, metals, materialColors, makingCharges, productStyles, stones, stoneShapes, sizes, occasions, returnPolicies, karigars] =
      await Promise.all([
        prisma.jewelleryType.findMany({ where: live, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, icon: true } }),
        prisma.metalMaster.findMany({
          where: live,
          orderBy: [{ metalType: "asc" }, { karat: "asc" }],
          select: { id: true, metalType: true, karat: true, purityFactor: true, ratePerGram: true, marginPerGram: true, isVisibleOnPDP: true },
        }),
        prisma.materialColor.findMany({ where: live, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, hexCode: true } }),
        prisma.makingChargeMaster.findMany({
          where: live,
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true, appliesTo: true, model: true, valuePerGram: true, minCharge: true, maxCharge: true },
        }),
        prisma.productStyle.findMany({ where: live, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, icon: true } }),
        prisma.stoneMaster.findMany({
          where: live,
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            defaultRatePerCarat: true,
            defaultClarity: true,
            defaultColorGrade: true,
            defaultShape: true,
            certification: true,
          },
        }),
        prisma.stoneShape.findMany({ where: live, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, icon: true } }),
        prisma.sizeMaster.findMany({
          where: live,
          orderBy: [{ type: "asc" }, { sortOrder: "asc" }],
          select: { id: true, type: true, value: true, displayValue: true, sortOrder: true },
        }),
        prisma.occasionMaster.findMany({ where: live, orderBy: { sortOrder: "asc" }, select: { id: true, name: true, slug: true, season: true } }),
        prisma.returnPolicy.findMany({
          where: live,
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true, returnDays: true, refundType: true, isDefault: true },
        }),
        prisma.karigar.findMany({
          where: live,
          orderBy: { name: "asc" },
          select: { id: true, name: true, expertise: true, location: true, commissionPercent: true },
        }),
      ]);
    return { jewelleryTypes, metals, materialColors, makingCharges, productStyles, stones, stoneShapes, sizes, occasions, returnPolicies, karigars };
  },
};
