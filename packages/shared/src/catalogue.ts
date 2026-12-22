// Request bodies for catalogue admin (categories, collections, banners).
// Only these fields reach the database; anything else in the body is dropped.
import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);
const optText = (max: number) => text(max).optional().nullable().transform((v) => (v ? v : null));
const imageUrl = z.string().trim().url("Image must be a URL").max(1000);

const groupFields = {
  name: text(100).min(2, "Name must be at least 2 characters"),
  description: optText(2000),
  image: imageUrl.optional().nullable(),
  publicId: optText(300),
  isActive: z.boolean().optional(),
};

/** gender / occasion make it a rule category: it lists every product made for that, instead of by jewellery type. */
export const categoryBodySchema = z.object({ ...groupFields, parentId: z.string().min(1).optional().nullable(), gender: optText(40), occasion: optText(60) });
export const categoryUpdateSchema = categoryBodySchema.partial();
export const collectionBodySchema = z.object(groupFields);
export const collectionUpdateSchema = collectionBodySchema.partial();

export const BANNER_POSITIONS = ["HERO", "PROMO", "CATEGORY", "NEWSLETTER"] as const;
const bannerFields = {
  title: optText(150),
  subtitle: optText(200),
  description: optText(1000),
  image: imageUrl,
  publicId: optText(300),
  link: optText(500),
  buttonText: optText(40),
  position: z.enum(BANNER_POSITIONS).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
  isActive: z.boolean().optional(),
};
export const bannerBodySchema = z.object(bannerFields);
export const bannerUpdateSchema = bannerBodySchema.partial();

export type CategoryBody = z.infer<typeof categoryBodySchema>;
export type CollectionBody = z.infer<typeof collectionBodySchema>;
export type BannerBody = z.infer<typeof bannerBodySchema>;

/** Most of one piece (or one set configuration) a bag line can hold. */
export const CART_MAX_QTY = 10;

/** Stock written on a made-to-order variant so it never blocks checkout. Real (ready) stock is always below it. */
export const MADE_TO_ORDER_STOCK = 9999;

/** How a product is sold: made on request, or only from ready pieces. There is no mix of the two. */
export const SELL_MODES = ["mto", "ready"] as const;
export type SellMode = (typeof SELL_MODES)[number];
/** Longest making time the product form accepts. */
export const MAKE_DAYS_MAX = 180;

export type StockState = "ready" | "made-to-order" | "out";
export interface StockLevel {
  stockQuantity: number;
  /** can be made once the ready pieces run out */
  madeToOrder?: boolean;
}

/** Ready pieces of a variant (0 for one that is only made to order). */
export const readyPieces = (v: StockLevel) => (v.stockQuantity < MADE_TO_ORDER_STOCK ? Math.max(0, v.stockQuantity) : 0);

/**
 * How an order for `qty` pieces of a variant is met. All from ready stock, or all made to order:
 * a line is never split. The order transaction (takeStock) follows the same rule.
 */
export function stockState(v: StockLevel, qty = 1): StockState {
  if (qty > 0 && readyPieces(v) >= qty) return "ready";
  return v.stockQuantity >= MADE_TO_ORDER_STOCK || v.madeToOrder ? "made-to-order" : "out";
}
