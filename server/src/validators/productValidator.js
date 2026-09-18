import { z } from "zod";

// Variant schema
const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().min(1, "SKU is required"),
  price: z.union([z.number(), z.string()]).transform((v) => parseFloat(v)),
  compareAtPrice: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .transform((v) => (v ? parseFloat(v) : null)),
  stockQuantity: z
    .union([z.number(), z.string()])
    .transform((v) => parseInt(v) || 0),
  size: z.string().optional().nullable(),
  metalType: z.string().optional().nullable(),
  metalPurity: z.string().optional().nullable(),
  metalColor: z.string().optional().nullable(),
  weight: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .transform((v) => (v ? parseFloat(v) : null)),
  isActive: z.boolean().optional().default(true),
});

// Image schema
const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().min(1, "Image URL is required"),
  altText: z.string().optional().nullable(),
  sortOrder: z
    .union([z.number(), z.string()])
    .optional()
    .transform((v) => parseInt(v) || 0),
  isPrimary: z.boolean().optional().default(false),
});

// ============================================
// CREATE PRODUCT SCHEMA
// ============================================
export const createProductSchema = z.object({
  body: z.object({
    name: z
      .string()
      .min(2, "Product name must be at least 2 characters")
      .max(200),
    description: z
      .string()
      .min(10, "Description must be at least 10 characters"),
    shortDescription: z.string().optional().nullable(),
    categoryId: z.string().min(1, "Category is required"),
    brand: z.string().optional().nullable(),
    material: z.string().optional().nullable(),
    gender: z.enum(["men", "women", "unisex"]).optional().nullable(),

    // Pricing
    basePrice: z
      .union([z.number(), z.string()])
      .transform((v) => parseFloat(v)),
    compareAtPrice: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((v) => (v ? parseFloat(v) : null)),
    discount: z
      .union([z.number(), z.string()])
      .optional()
      .transform((v) => parseFloat(v) || 0),

    // Flags
    isFeatured: z.boolean().optional().default(false),
    isBestSeller: z.boolean().optional().default(false),
    isNewArrival: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),

    // Jewelry-specific
    metalType: z.string().optional().nullable(),
    metalPurity: z.string().optional().nullable(),
    metalColor: z.string().optional().nullable(),
    stoneType: z.string().optional().nullable(),
    stoneShape: z.string().optional().nullable(),
    stoneColor: z.string().optional().nullable(),
    stoneClarity: z.string().optional().nullable(),
    stoneCarat: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((v) => (v ? parseFloat(v) : null)),
    totalCaratWeight: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((v) => (v ? parseFloat(v) : null)),
    certification: z.string().optional().nullable(),
    certificationNo: z.string().optional().nullable(),
    dimensions: z.string().optional().nullable(),
    size: z.string().optional().nullable(),
    weight: z
      .union([z.number(), z.string()])
      .optional()
      .nullable()
      .transform((v) => (v ? parseFloat(v) : null)),

    // Relations
    variants: z.array(variantSchema).optional().default([]),
    images: z.array(imageSchema).optional().default([]),
    collectionIds: z.array(z.string()).optional().default([]),
  }),
});

// ============================================
// UPDATE PRODUCT SCHEMA
// ============================================
export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
  params: z.object({
    id: z.string().min(1),
  }),
});

// ============================================
// PRODUCT QUERY SCHEMA
// ============================================
export const productQuerySchema = z.object({
  query: z
    .object({
      search: z.string().optional(),
      category: z.string().optional(),
      collection: z.string().optional(),
      minPrice: z.string().optional(),
      maxPrice: z.string().optional(),
      metalType: z.string().optional(),
      metalPurity: z.string().optional(),
      stoneType: z.string().optional(),
      gender: z.string().optional(),
      size: z.string().optional(),
      certification: z.string().optional(),
      isFeatured: z.string().optional(),
      isBestSeller: z.string().optional(),
      isNewArrival: z.string().optional(),
      isActive: z.string().optional(),
      sort: z
        .enum([
          "newest",
          "oldest",
          "price-asc",
          "price-desc",
          "name-asc",
          "name-desc",
          "popularity",
          "rating",
        ])
        .optional(),
      page: z.string().optional(),
      limit: z.string().optional(),
    })
    .passthrough(),
});
