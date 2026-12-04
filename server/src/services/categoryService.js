import prisma from "../config/database.js";
import { generateSlug, generateUniqueSlug } from "../utils/slug.js";
import { cache } from "../utils/cache.js";

class CategoryService {
  async getAllCategories() {
    const hit = cache.get("categories:all");
    if (hit) return hit;
    const rows = await prisma.category.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: { name: "asc" },
    });
    cache.set("categories:all", rows, 120);
    return rows;
  }

  async getCategoryBySlug(slug) {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: { isActive: true },
          include: {
            images: {
              where: { isPrimary: true },
              take: 1,
            },
          },
        },
        _count: {
          select: { products: true },
        },
      },
    });

    if (!category) {
      throw new Error("Category not found");
    }

    return category;
  }

  async createCategory(categoryData) {
    const slug = await generateUniqueSlug(categoryData.name, prisma.category);

    return await prisma.category.create({
      data: {
        ...categoryData,
        slug,
      },
    });
  }

  async updateCategory(id, updateData) {
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new Error("Category not found");
    }

    return await prisma.category.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteCategory(id) {
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new Error("Category not found");
    }

    return await prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }
}

export default new CategoryService();
