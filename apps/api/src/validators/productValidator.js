import { z } from "zod";

// ============================================
// SHARED SUB-SCHEMAS
// ============================================

const imageSchema = z.object({
  url: z.string().min(1, "Image URL is required"),
  publicId: z.string().nullable().optional(),
  altText: z.string().nullable().optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const variantSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  price: z.union([z.number(), z.string()]).transform((v) => parseFloat(v)),
  compareAtPrice: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  stockQuantity: z
    .union([z.number(), z.string()])
    .optional()
    .transform((v) => (v === undefined ? 0 : parseInt(v))),
  size: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  metalType: z.string().nullable().optional(),
  metalPurity: z.string().nullable().optional(),
  metalColor: z.string().nullable().optional(),
  weight: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  metalNetWeight: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  stoneWeight: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  otherWeight: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  grossWeight: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  makingChargeValue: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  wastagePercent: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  makingChargeModel: z.string().nullable().optional(),
  makingChargeMin: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  makingChargeMax: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  isActive: z.boolean().optional(),
});

const stoneSchema = z.object({
  category: z.enum(["MAIN", "SIDE"]).optional(),
  stoneType: z.string().min(1),
  shape: z.string().nullable().optional(),
  cut: z.string().nullable().optional(),
  colorGrade: z.string().nullable().optional(),
  clarity: z.string().nullable().optional(),
  origin: z.string().nullable().optional(),
  caratPerStone: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  stoneCount: z
    .union([z.number(), z.string()])
    .optional()
    .transform((v) => (v === undefined ? 1 : parseInt(v))),
  totalCarat: z
    .union([z.number(), z.string()])
    .optional()
    .transform((v) => (v === undefined ? 0 : parseFloat(v))),
  ratePerCarat: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  pricingBasis: z.enum(["PER_STONE", "PER_PARCEL", "PER_CARAT"]).optional(),
  rate: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  totalValue: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
  isParcelPriced: z.boolean().optional(),
  certification: z.string().nullable().optional(),
  certificationNo: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// ============================================
// KIT SUB-SCHEMAS
// ============================================

const KIT_TYPES = [
  "HATH_PHOOL",
  "COUPLE_BANDS",
  "RING_BRACELET_SET",
  "NECKLACE_EARRING_SET",
  "NECKLACE_SET",
  "BRIDAL_SET",
  "BANGLE_SET",
  "ANKLET_SET",
  "CUSTOM_BUNDLE",
];

const COMPONENT_ROLES = [
  "MEDALLION",
  "BRACELET",
  "RING",
  "CHAIN",
  "NECKLACE",
  "PENDANT",
  "EARRING",
  "EAR_TOPS",
  "EAR_DROPS",
  "TIKKA",
  "MAANG_TIKKA",
  "MATHAPATTI",
  "NOSE_PIN",
  "BANGLE",
  "KADA",
  "ANKLET",
  "MENS_BAND",
  "WOMENS_BAND",
  "ACCESSORY",
  "COMPONENT",
];

const kitComponentSchema = z
  .object({
    productId: z.string().nullable().optional(),
    variantId: z.string().nullable().optional(),
    componentName: z.string().nullable().optional(),
    componentDescription: z.string().nullable().optional(),
    componentImageUrl: z.string().nullable().optional(),
    componentSku: z.string().nullable().optional(),
    componentPrice: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    componentWeight: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    metalNetWeight: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    stoneWeight: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    otherWeight: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    grossWeight: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    makingChargeValue: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    wastagePercent: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    componentMetalType: z.string().nullable().optional(),
    componentMetalKarat: z.string().nullable().optional(),
    componentMetalColor: z.string().nullable().optional(),
    componentMetalPurity: z.string().nullable().optional(),
    componentMakingChargeModel: z.string().nullable().optional(),
    componentMakingChargeMin: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    componentMakingChargeMax: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    componentIsHallmarked: z.boolean().optional(),
    componentStoneType: z.string().nullable().optional(),
    componentStoneCarat: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseFloat(v))),
    componentStoneCount: z
      .union([z.number(), z.string(), z.null()])
      .optional()
      .transform((v) => (v === null || v === "" ? null : parseInt(v))),
    role: z.enum(COMPONENT_ROLES),
    groupIdentifier: z.string().nullable().optional(),
    fingerSlot: z.number().int().min(1).max(5).nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
    quantity: z.number().int().min(1).optional(),
    displayLabel: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    extraData: z.any().optional(),
    isOptional: z.boolean().optional(),
  })
  .refine(
    (data) => {
      const hasProduct = data.productId && data.productId.trim().length > 0;
      const hasName =
        data.componentName && data.componentName.trim().length > 0;
      return hasProduct || hasName;
    },
    {
      message:
        "Each component needs either a linked product or a component name",
      path: ["productId"],
    },
  );

const kitImageSchema = z.object({
  url: z.string().min(1),
  publicId: z.string().nullable().optional(),
  altText: z.string().nullable().optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

// ============================================
// PRODUCT QUERY
// ============================================

export const productQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  collection: z.string().optional(),
  minPrice: z.string().optional(),
  maxPrice: z.string().optional(),
  metalType: z.string().optional(),
  metalPurity: z.string().optional(),
  metalColor: z.string().optional(),
  stoneType: z.string().optional(),
  gender: z.string().optional(),
  size: z.string().optional(),
  certification: z.string().optional(),
  brand: z.string().optional(),
  isActive: z.string().optional(),
  isFeatured: z.string().optional(),
  isBestSeller: z.string().optional(),
  isNewArrival: z.string().optional(),
  sort: z.string().optional(),
  page: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
  stone: z.string().max(200).optional(),
  occasion: z.string().max(300).optional(),
  readyToShip: z.enum(["true", "false"]).optional(),
  cursor: z.string().max(40).optional(),
});

// ============================================
// KIT QUERY
// ============================================

export const kitQuerySchema = z.object({
  search: z.string().optional(),
  kitType: z.string().optional(),
  category: z.string().optional(),
  collection: z.string().optional(),
  minPrice: z.string().optional(),
  maxPrice: z.string().optional(),
  metalType: z.string().optional(),
  metalPurity: z.string().optional(),
  ringCount: z.string().optional(),
  occasion: z.string().optional(),
  brand: z.string().optional(),
  isActive: z.string().optional(),
  isFeatured: z.string().optional(),
  isBestSeller: z.string().optional(),
  isNewArrival: z.string().optional(),
  isCustomizable: z.string().optional(),
  sort: z.string().optional(),
  page: z.union([z.string(), z.number()]).optional(),
  limit: z.union([z.string(), z.number()]).optional(),
});

// ============================================
// HELPERS — tolerant parsers
// ============================================
// Empty string / null / undefined / NaN → default value
const tolerantNumber = (defaultVal = null) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined || v === "") return defaultVal;
      const n = parseFloat(v);
      return isNaN(n) ? defaultVal : n;
    });

const tolerantInt = (defaultVal = null) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined || v === "") return defaultVal;
      const n = parseInt(v);
      return isNaN(n) ? defaultVal : n;
    });

// String: empty → null (optional fields)
const optionalString = () =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const s = String(v).trim();
      return s === "" ? null : s;
    });

// ============================================
// CREATE PRODUCT
// ============================================

export const createProductSchema = z.object({
  // Required: name and categoryId only
  name: z.string().min(2, "Name must be at least 2 characters"),
  categoryId: z.string().min(1, "Category is required"),

  // Optional with auto-defaults
  description: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      const s = v === null || v === undefined ? "" : String(v).trim();
      return s === "" ? "No description provided" : s;
    }),
  shortDescription: optionalString(),
  brand: optionalString(),
  material: optionalString(),
  gender: optionalString(),

  // Base price: auto-default to 1 if blank or invalid
  basePrice: tolerantNumber(1),
  compareAtPrice: tolerantNumber(null),
  discount: tolerantNumber(0),

  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isComponent: z.boolean().optional(),
  componentLabel: optionalString(),

  // Metal
  metalType: optionalString(),
  metalPurity: optionalString(),
  metalKarat: optionalString(),
  metalColor: optionalString(),
  metalWeight: tolerantNumber(null),
  metalFinish: optionalString(),
  metalNetWeight: tolerantNumber(null),
  stoneWeight: tolerantNumber(null),
  otherWeight: tolerantNumber(null),
  grossWeight: tolerantNumber(null),

  // Making charge
  makingChargeModel: optionalString(),
  makingChargeValue: tolerantNumber(null),
  makingChargeMin: tolerantNumber(null),
  makingChargeMax: tolerantNumber(null),
  wastagePercent: tolerantNumber(null),
  isHallmarked: z.boolean().optional(),

  // Stone
  stoneType: optionalString(),
  stoneShape: optionalString(),
  stoneCut: optionalString(),
  stoneColor: optionalString(),
  stoneColorGrade: optionalString(),
  stoneClarity: optionalString(),
  stoneCarat: tolerantNumber(null),
  totalCaratWeight: tolerantNumber(null),
  stoneCount: tolerantInt(null),
  stoneSetting: optionalString(),
  stonePolish: optionalString(),
  stoneSymmetry: optionalString(),

  // Certification
  certification: optionalString(),
  certificationNo: optionalString(),
  certificationUrl: optionalString(),
  certificationDate: z
    .union([z.string(), z.date(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined || v === "") return null;
      const d = new Date(v);
      return isNaN(d.getTime()) ? null : d;
    }),
  hallmark: optionalString(),

  // Dimensions
  dimensions: optionalString(),
  size: optionalString(),
  length: optionalString(),
  width: optionalString(),
  height: optionalString(),
  thickness: optionalString(),
  weight: tolerantNumber(null),

  // Additional
  careInstructions: optionalString(),
  warranty: optionalString(),
  madeIn: optionalString(),

  // Master panel links
  jewelleryTypeId: optionalString(),
  productStyleId: optionalString(),
  karigarId: optionalString(),
  returnPolicyId: optionalString(),
  materialColorId: optionalString(),
  occasion: optionalString(),

  // Relations
  images: z.array(imageSchema).optional(),
  variants: z.array(variantSchema).optional(),
  collectionIds: z.array(z.string()).optional(),
  stones: z.array(stoneSchema).optional(),
});

// ============================================
// UPDATE PRODUCT — everything optional
// ============================================

export const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  categoryId: z.string().min(1).optional(),

  description: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      const s = v === null ? "" : String(v).trim();
      return s === "" ? "No description provided" : s;
    }),
  shortDescription: optionalString(),
  brand: optionalString(),
  material: optionalString(),
  gender: optionalString(),

  basePrice: tolerantNumber(undefined),
  compareAtPrice: tolerantNumber(null),
  discount: tolerantNumber(0),

  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isComponent: z.boolean().optional(),
  componentLabel: optionalString(),

  metalType: optionalString(),
  metalPurity: optionalString(),
  metalKarat: optionalString(),
  metalColor: optionalString(),
  metalWeight: tolerantNumber(null),
  metalFinish: optionalString(),
  metalNetWeight: tolerantNumber(null),
  stoneWeight: tolerantNumber(null),
  otherWeight: tolerantNumber(null),
  grossWeight: tolerantNumber(null),

  makingChargeModel: optionalString(),
  makingChargeValue: tolerantNumber(null),
  makingChargeMin: tolerantNumber(null),
  makingChargeMax: tolerantNumber(null),
  wastagePercent: tolerantNumber(null),
  isHallmarked: z.boolean().optional(),

  stoneType: optionalString(),
  stoneShape: optionalString(),
  stoneCut: optionalString(),
  stoneColor: optionalString(),
  stoneColorGrade: optionalString(),
  stoneClarity: optionalString(),
  stoneCarat: tolerantNumber(null),
  totalCaratWeight: tolerantNumber(null),
  stoneCount: tolerantInt(null),
  stoneSetting: optionalString(),
  stonePolish: optionalString(),
  stoneSymmetry: optionalString(),

  certification: optionalString(),
  certificationNo: optionalString(),
  certificationUrl: optionalString(),
  certificationDate: z
    .union([z.string(), z.date(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined || v === "") return null;
      const d = new Date(v);
      return isNaN(d.getTime()) ? null : d;
    }),
  hallmark: optionalString(),

  dimensions: optionalString(),
  size: optionalString(),
  length: optionalString(),
  width: optionalString(),
  height: optionalString(),
  thickness: optionalString(),
  weight: tolerantNumber(null),

  careInstructions: optionalString(),
  warranty: optionalString(),
  madeIn: optionalString(),

  jewelleryTypeId: optionalString(),
  productStyleId: optionalString(),
  karigarId: optionalString(),
  returnPolicyId: optionalString(),
  materialColorId: optionalString(),
  occasion: optionalString(),

  images: z.array(imageSchema).optional(),
  variants: z.array(variantSchema).optional(),
  collectionIds: z.array(z.string()).optional(),
  stones: z.array(stoneSchema).optional(),
});

// ============================================
// CREATE KIT — same tolerant approach
// ============================================

export const createKitSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => {
      const s = v === null || v === undefined ? "" : String(v).trim();
      return s === "" ? "No description provided" : s;
    }),
  shortDescription: optionalString(),
  slug: optionalString(),
  kitType: z.enum(KIT_TYPES, {
    error: "Please select a valid kit type",
  }),
  categoryId: optionalString(),
  brand: optionalString(),

  basePrice: tolerantNumber(1),
  compareAtPrice: tolerantNumber(null),
  discount: tolerantNumber(0),

  totalWeightGrams: tolerantNumber(null),
  totalMetalWeight: tolerantNumber(null),
  totalCaratWeight: tolerantNumber(null),
  totalStoneCount: tolerantInt(null),

  metalNetWeight: tolerantNumber(null),
  stoneWeight: tolerantNumber(null),
  otherWeight: tolerantNumber(null),
  grossWeight: tolerantNumber(null),

  makingChargeModel: optionalString(),
  makingChargeValue: tolerantNumber(null),
  wastagePercent: tolerantNumber(null),
  isHallmarked: z.boolean().optional(),

  ringCount: tolerantInt(null),
  chainCount: tolerantInt(null),
  isCustomizable: z.boolean().optional(),
  minRingCount: tolerantInt(null),
  maxRingCount: tolerantInt(null),

  metalType: optionalString(),
  metalPurity: optionalString(),
  metalKarat: optionalString(),
  metalColor: optionalString(),

  stoneType: optionalString(),
  stoneShape: optionalString(),
  stoneClarity: optionalString(),
  stoneColorGrade: optionalString(),

  certification: optionalString(),
  certificationNo: optionalString(),
  hallmark: optionalString(),

  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isActive: z.boolean().optional(),

  occasion: optionalString(),
  careInstructions: optionalString(),
  warranty: optionalString(),
  madeIn: optionalString(),

  images: z.array(kitImageSchema).optional(),
  components: z.array(kitComponentSchema).optional(),
  collectionIds: z.array(z.string()).optional(),
  stones: z.array(stoneSchema).optional(),
});

export const updateKitSchema = createKitSchema.partial();
