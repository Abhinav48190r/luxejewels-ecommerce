import { collectionBodySchema, collectionUpdateSchema } from "@luxe/shared/catalogue";
import { collectionRepository as repo } from "../repositories/catalogueRepository.ts";
import { parseBody } from "../lib/validate.ts";
import { notFound } from "../lib/errors.ts";
import { cache } from "../utils/cache.js";

const CACHE_KEY = "collections:all";

const collectionService = {
  async getAllCollections() {
    const hit = cache.get(CACHE_KEY);
    if (hit) return hit;
    const rows = await repo.listWithLiveItems();
    cache.set(CACHE_KEY, rows, 120);
    return rows;
  },

  async getCollectionBySlug(slug: string) {
    const collection = await repo.findLiveBySlug(slug);
    // an archived or empty collection is hidden, even from a saved link
    if (!collection || collection._count.products + collection._count.kits === 0) throw notFound("Collection not found");
    return collection;
  },

  async createCollection(body: unknown) {
    const data = parseBody(collectionBodySchema, body);
    return repo.create({ ...data, slug: await repo.uniqueSlug(data.name) });
  },

  async updateCollection(id: string, body: unknown) {
    const data = parseBody(collectionUpdateSchema, body);
    if (!(await repo.findById(id))) throw notFound("Collection not found");
    return repo.update(id, data);
  },

  async deleteCollection(id: string) {
    if (!(await repo.findById(id))) throw notFound("Collection not found");
    return repo.archive(id);
  },
};

export default collectionService;
