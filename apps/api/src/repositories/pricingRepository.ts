// Pricing: the Master Panel document (PricingMaster "main"), the metal-rate log, and the
// stored listing prices the re-pricer keeps in step with the engine.
import { Prisma } from "@prisma/client";
import prisma from "../config/database.js";

const MASTER_ID = "main";

export const pricingRepository = {
  /** Active rows of the old per-metal rate table (used once, to seed the first master). */
  legacyRates: () => prisma.pricingConfig.findMany({ where: { isActive: true } }),

  masterVersion: async () => (await prisma.pricingMaster.findUnique({ where: { id: MASTER_ID }, select: { version: true } }))?.version ?? null,
  master: () => prisma.pricingMaster.findUnique({ where: { id: MASTER_ID } }),
  masterMeta: () => prisma.pricingMaster.findUnique({ where: { id: MASTER_ID }, select: { updatedAt: true, updatedBy: true } }),
  createMaster: (data: Prisma.InputJsonValue, updatedBy: string) => prisma.pricingMaster.create({ data: { id: MASTER_ID, data, version: 1, updatedBy } }),
  /** Saves the master together with the products and sets a rename in it touches: all of them or none. */
  writeMaster: (data: Prisma.InputJsonValue, version: number, updatedBy: string | null, specs: { id: string; set: boolean; spec: Prisma.InputJsonValue }[] = []) =>
    prisma.$transaction([
      prisma.pricingMaster.upsert({
        where: { id: MASTER_ID },
        update: { data, version, updatedBy },
        create: { id: MASTER_ID, data, version, updatedBy },
      }),
      ...specs.map(({ id, set, spec }) =>
        set ? prisma.productKit.update({ where: { id }, data: { setSpec: spec } }) : prisma.product.update({ where: { id }, data: { pricingSpec: spec } }),
      ),
    ]),

  logRate: (entry: { metal: string; purity: string; unit: string; oldRate: number; newRate: number; source: string; userId: string | null }) =>
    prisma.pricingRateLog.create({ data: entry }),
  rateLog: (take: number) => prisma.pricingRateLog.findMany({ orderBy: { createdAt: "desc" }, take }),

  /** Live product / set specs for a customer quote (inactive pieces are not quoted). */
  activeProductSpec: (id: string) => prisma.product.findFirst({ where: { id, isActive: true }, select: { id: true, name: true, pricingSpec: true } }),
  activeKitSpec: (id: string) => prisma.productKit.findFirst({ where: { id, isActive: true }, select: { id: true, setSpec: true } }),

  // ---- re-pricing of stored listing prices
  specProducts: () => prisma.product.findMany({ where: { pricingSpec: { not: Prisma.DbNull } }, select: { id: true, name: true, pricingSpec: true } }),
  specKits: () => prisma.productKit.findMany({ where: { setSpec: { not: Prisma.DbNull } }, select: { id: true, name: true, setSpec: true } }),
  setVariantPrice: (productId: string, sku: string, price: number, weight: number | null) =>
    prisma.productVariant.updateMany({ where: { productId, sku }, data: { price, metalNetWeight: weight, weight } }),
  setProductBasePrice: (id: string, basePrice: number) => prisma.product.update({ where: { id }, data: { basePrice } }),
  setKitBasePrice: (id: string, basePrice: number, totalMetalWeight: number | null) =>
    prisma.productKit.update({ where: { id }, data: { basePrice, totalMetalWeight } }),
};
