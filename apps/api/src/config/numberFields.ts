import { Prisma } from "@prisma/client";

// These columns are Decimal in the database so rates and percentages never pick up
// float rounding. Prisma reads Decimal as an object (and JSON writes it as a string),
// so they are turned back into plain numbers on read: the pricing code and the API
// responses see the same values they always did. Writes accept plain numbers as-is.
// Add a column here when it moves from Float to Decimal and the code expects a number.
const num = (v: Prisma.Decimal | null) => (v === null ? null : v.toNumber());
const req = (v: Prisma.Decimal) => v.toNumber();

export const numberFields = Prisma.defineExtension({
  name: "numberFields",
  result: {
    pricingConfig: {
      defaultWastage: { needs: { defaultWastage: true }, compute: (r) => req(r.defaultWastage) },
    },
    product: {
      discount: { needs: { discount: true }, compute: (r) => req(r.discount) },
      wastagePercent: { needs: { wastagePercent: true }, compute: (r) => req(r.wastagePercent) },
    },
    productVariant: {
      wastagePercent: { needs: { wastagePercent: true }, compute: (r) => num(r.wastagePercent) },
    },
    productKit: {
      discount: { needs: { discount: true }, compute: (r) => req(r.discount) },
      wastagePercent: { needs: { wastagePercent: true }, compute: (r) => req(r.wastagePercent) },
    },
    kitComponent: {
      wastagePercent: { needs: { wastagePercent: true }, compute: (r) => num(r.wastagePercent) },
    },
    metalMaster: {
      purityFactor: { needs: { purityFactor: true }, compute: (r) => req(r.purityFactor) },
      ratePerGram: { needs: { ratePerGram: true }, compute: (r) => req(r.ratePerGram) },
      marginPerGram: { needs: { marginPerGram: true }, compute: (r) => req(r.marginPerGram) },
      defaultWastage: { needs: { defaultWastage: true }, compute: (r) => req(r.defaultWastage) },
    },
    metalRateHistory: {
      ratePerGram: { needs: { ratePerGram: true }, compute: (r) => req(r.ratePerGram) },
      marginPerGram: { needs: { marginPerGram: true }, compute: (r) => req(r.marginPerGram) },
    },
    makingChargeMaster: {
      valuePerGram: { needs: { valuePerGram: true }, compute: (r) => req(r.valuePerGram) },
      minCharge: { needs: { minCharge: true }, compute: (r) => num(r.minCharge) },
      maxCharge: { needs: { maxCharge: true }, compute: (r) => num(r.maxCharge) },
    },
    stoneMaster: {
      defaultRatePerCarat: { needs: { defaultRatePerCarat: true }, compute: (r) => num(r.defaultRatePerCarat) },
    },
    sizeWeightFactor: {
      weightFactor: { needs: { weightFactor: true }, compute: (r) => req(r.weightFactor) },
      stepValue: { needs: { stepValue: true }, compute: (r) => num(r.stepValue) },
    },
    karigar: {
      commissionPercent: { needs: { commissionPercent: true }, compute: (r) => req(r.commissionPercent) },
    },
  },
});
