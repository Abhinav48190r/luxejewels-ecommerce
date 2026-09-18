import prisma from "../config/database.js";
import { generateSlug, generateUniqueSlug } from "../utils/slug.js";

class CollectionService {
  async getAllCollections() {
    return await prisma.collection.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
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
