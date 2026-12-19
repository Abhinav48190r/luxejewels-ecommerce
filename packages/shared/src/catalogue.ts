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

export const categoryBodySchema = z.object({ ...groupFields, parentId: z.string().min(1).optional().nullable() });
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
