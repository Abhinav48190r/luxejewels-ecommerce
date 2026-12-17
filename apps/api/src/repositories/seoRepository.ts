// What the sitemap lists: slugs and last-change dates of every live page.
import prisma from "../config/database.js";

const SLUG = { where: { isActive: true }, select: { slug: true, updatedAt: true } };

export const seoRepository = {
  sitemapEntries: async () => {
    const [products, kits, categories, collections] = await Promise.all([
      prisma.product.findMany(SLUG),
      prisma.productKit.findMany(SLUG),
      prisma.category.findMany(SLUG),
      prisma.collection.findMany(SLUG),
    ]);
    return { products, kits, categories, collections };
  },
};
