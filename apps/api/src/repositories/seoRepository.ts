// What the sitemap lists: slugs and last-change dates of every live page.
import prisma from "../config/database.js";

const SLUG = { where: { isActive: true }, select: { slug: true, updatedAt: true } };

export const seoRepository = {
  sitemapEntries: async () => {
    const [products, kits, categories, collections] = await Promise.all([
      prisma.product.findMany(SLUG),
      prisma.productKit.findMany(SLUG),
      // only groups a shopper can open: an empty collection is a 404, an empty category an empty page
      prisma.category.findMany({ ...SLUG, where: { isActive: true, products: { some: { isActive: true } } } }),
      prisma.collection.findMany({
        ...SLUG,
        where: { isActive: true, OR: [{ products: { some: { product: { isActive: true } } } }, { kits: { some: { kit: { isActive: true } } } }] },
      }),
    ]);
    return { products, kits, categories, collections };
  },
};
