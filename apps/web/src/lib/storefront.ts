// Data the storefront shell needs on every page: the mega menu, today's gold rate and the
// search history. Each request is made once per page load and shared by every caller.
import { apiGet } from "./api";

export interface FacetOption {
  value: string;
  label?: string;
  count: number;
}

export interface MenuData {
  categories: FacetOption[];
  occasions: FacetOption[];
  metals: FacetOption[];
  collections: { name: string; slug: string; count: number }[];
}

interface CollectionRow {
  name: string;
  slug: string;
  isActive?: boolean;
  _count?: { products?: number };
}

interface Facets {
  categories?: FacetOption[];
  occasions?: FacetOption[];
  metals?: FacetOption[];
}

export const occasionHref = (o: string) => `/products?occasion=${encodeURIComponent(o)}`;

let menuPending: Promise<MenuData> | null = null;

/** Categories, occasions and metals that have live products, and collections that are not empty. */
export function loadMenu(): Promise<MenuData> {
  if (!menuPending) {
    menuPending = Promise.all([
      apiGet<Facets>("/products/facets").catch(() => null),
      apiGet<CollectionRow[]>("/collections").catch(() => null),
    ]).then(([f, c]) => {
      const facets = f?.data ?? {};
      const live = (list?: FacetOption[]) => (list ?? []).filter((x) => x.count > 0);
      const data: MenuData = {
        categories: live(facets.categories),
        occasions: live(facets.occasions),
        metals: live(facets.metals),
        collections: (c?.data ?? [])
          .filter((x) => x.isActive !== false && (x._count?.products ?? 0) > 0)
          .map((x) => ({ name: x.name, slug: x.slug, count: x._count?.products ?? 0 })),
      };
      // a failed load is tried again on the next call instead of staying empty
      if (!f || !c) menuPending = null;
      return data;
    });
  }
  return menuPending;
}

export interface GoldRate {
  purity: string;
  /** selling price for 10 g, in rupees */
  per10g: number;
  updatedAt: string | null;
}

interface RatesResponse {
  rates: { metalId: string; purity: string; perGram: number | null }[];
  updatedAt: string | null;
}

let ratePending: Promise<GoldRate | null> | null = null;

/** Today's 22K gold rate for 10 g, or null when gold is paused or the rate can't be read. */
export function loadGoldRate(purity = "22K"): Promise<GoldRate | null> {
  if (!ratePending) {
    ratePending = apiGet<RatesResponse>("/pricing/today")
      .then((r) => {
        const row = r.data.rates.find((x) => x.metalId === "gold" && x.purity === purity);
        if (!row?.perGram) return null;
        return { purity, per10g: Math.round(row.perGram * 10), updatedAt: r.data.updatedAt };
      })
      .catch(() => {
        ratePending = null;
        return null;
      });
  }
  return ratePending;
}

// ---- recent searches, kept in this browser only
const SEARCH_KEY = "luxe-recent-searches";
const MAX_SEARCHES = 6;

export function recentSearches(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(SEARCH_KEY) || "[]");
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string").slice(0, MAX_SEARCHES) : [];
  } catch {
    return [];
  }
}

export function rememberSearch(term: string): void {
  const t = term.trim().slice(0, 80);
  if (t.length < 2) return;
  const next = [t, ...recentSearches().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX_SEARCHES);
  try {
    localStorage.setItem(SEARCH_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: the list simply stays empty */
  }
}

export function clearSearches(): void {
  try {
    localStorage.removeItem(SEARCH_KEY);
  } catch {
    /* storage blocked */
  }
}
