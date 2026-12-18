import { categoryBodySchema, categoryUpdateSchema } from "@luxe/shared/catalogue";
import { categoryRepository as repo } from "../repositories/catalogueRepository.ts";
import { parseBody } from "../lib/validate.ts";
import { badRequest, notFound } from "../lib/errors.ts";
import { cache } from "../utils/cache.js";

const CACHE_KEY = "categories:all";

async function checkParent(parentId: string | null | undefined, selfId?: string) {
  if (!parentId) return;
  if (parentId === selfId) throw badRequest("A category can't be its own parent");
  if (!(await repo.findById(parentId))) throw badRequest("Parent category not found");
}

const categoryService = {
  async getAllCategories() {
    const hit = cache.get(CACHE_KEY);
    if (hit) return hit;
    const rows = await repo.listActive();
    cache.set(CACHE_KEY, rows, 120);
    return rows;
  },

  async getCategoryBySlug(slug: string) {
    const category = await repo.findBySlug(slug);
    // an archived category is hidden, even from a saved link
    if (!category || !category.isActive) throw notFound("Category not found");
    return category;
  },

  async createCategory(body: unknown) {
    const data = parseBody(categoryBodySchema, body);
    await checkParent(data.parentId);
    return repo.create({ ...data, slug: await repo.uniqueSlug(data.name) });
  },

  async updateCategory(id: string, body: unknown) {
    const data = parseBody(categoryUpdateSchema, body);
    if (!(await repo.findById(id))) throw notFound("Category not found");
    await checkParent(data.parentId, id);
    return repo.update(id, data);
  },

  async deleteCategory(id: string) {
    if (!(await repo.findById(id))) throw notFound("Category not found");
    return repo.archive(id);
  },
};

export default categoryService;
