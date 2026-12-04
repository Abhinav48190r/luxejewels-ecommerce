import prisma from "../config/database.js";
import { generateSlug, generateUniqueSlug } from "../utils/slug.js";
import { cache } from "../utils/cache.js";

class CollectionService {
  // Public list: only collections that have at least one live piece or set,
  // so shoppers never open an empty collection.
  async getAllCollections() {
    const hit = cache.get("collections:all");
    if (hit) return hit;
    const rows = await prisma.collection.findMany({
      where: {
        isActive: true,
        OR: [
          { products: { some: { product: { isActive: true } } } },
          { kits: { some: { kit: { isActive: true } } } },
        ],
      },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    cache.set("collections:all", rows, 120);
    return rows;
  }

  async getCollectionBySlug(slug) {
    const collection = await prisma.collection.findUnique({
      where: { slug },
      include: {
        products: {
          include: {
            product: {
              include: {
                images: {
                  where: { isPrimary: true },
                  take: 1,
                },
                category: true,
              },
            },
          },
        },
      },
    });

    if (!collection) {
      throw new Error("Collection not found");
    }

    return collection;
  }

  async createCollection(collectionData) {
    const slug = await generateUniqueSlug(
      collectionData.name,
      prisma.collection,
    );

    return await prisma.collection.create({
      data: {
        ...collectionData,
        slug,
      },
    });
  }

  async updateCollection(id, updateData) {
    const collection = await prisma.collection.findUnique({
      where: { id },
    });

    if (!collection) {
      throw new Error("Collection not found");
    }

    return await prisma.collection.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteCollection(id) {
    const collection = await prisma.collection.findUnique({
      where: { id },
    });

    if (!collection) {
      throw new Error("Collection not found");
    }

    return await prisma.collection.update({
      where: { id },
      data: { isActive: false },
    });
  }
}

export default new CollectionService();
