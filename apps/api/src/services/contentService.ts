// Info pages (About, FAQ, Care guide…): the edited text, or the built-in text until a page is edited.
import { CONTENT_SLUGS, DEFAULT_PAGES, contentPageSchema, isContentSlug, type ContentPage, type ContentSlug } from "@luxe/shared/content";
import { contentRepository as repo } from "../repositories/contentRepository.ts";
import { parseBody } from "../lib/validate.ts";
import { notFound } from "../lib/errors.ts";
import { cache } from "../utils/cache.js";

const key = (slug: string) => `content:${slug}`;

type Row = Awaited<ReturnType<typeof repo.find>>;
const toPage = (slug: ContentSlug, row: Row): ContentPage =>
  row
    ? { slug, title: row.title, eyebrow: row.eyebrow, summary: row.summary, body: row.body, customised: true, updatedAt: row.updatedAt.toISOString() }
    : { slug, ...DEFAULT_PAGES[slug], customised: false, updatedAt: null };

const slugOf = (raw: string): ContentSlug => {
  if (!isContentSlug(raw)) throw notFound("Page not found");
  return raw;
};

const contentService = {
  async get(raw: string): Promise<ContentPage> {
    const slug = slugOf(raw);
    const hit = cache.get(key(slug)) as ContentPage | undefined;
    if (hit) return hit;
    const page = toPage(slug, await repo.find(slug));
    cache.set(key(slug), page, 300);
    return page;
  },

  async list(): Promise<ContentPage[]> {
    const rows = new Map((await repo.all()).map((r) => [r.slug, r]));
    return CONTENT_SLUGS.map((slug) => toPage(slug, rows.get(slug) ?? null));
  },

  async save(raw: string, body: unknown, staffId: string | null): Promise<ContentPage> {
    const slug = slugOf(raw);
    const data = parseBody(contentPageSchema, body);
    const row = await repo.save(slug, data, staffId);
    cache.delete(key(slug));
    return toPage(slug, row);
  },

  async reset(raw: string): Promise<ContentPage> {
    const slug = slugOf(raw);
    await repo.remove(slug);
    cache.delete(key(slug));
    return toPage(slug, null);
  },
};

export default contentService;
