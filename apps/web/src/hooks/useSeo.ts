// Per-page SEO: <title>, description, Open Graph / Twitter cards, canonical link,
// robots (noindex for private pages) and optional JSON-LD structured data.
import { useEffect } from 'react';

const SITE = 'LuxeJewels';
const DEFAULT_DESC = "Fine jewellery priced live at today's gold and silver rate — rings, earrings, necklaces, bridal sets and more.";

const setMeta = (attr: 'name' | 'property', key: string, content: string | null | undefined) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null || content === '') { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
};

const absolute = (url: string | null | undefined): string | null => {
  if (!url) return null;
  try { return new URL(url, window.location.origin).href; } catch { return null; }
};

export interface SeoOptions {
  /** Page title; leave out (or null) to keep the site default. */
  title?: string | null;
  description?: string | null;
  image?: string | null;
  type?: 'website' | 'product' | 'article';
  /** Private or empty pages: robots noindex and no canonical link. */
  noindex?: boolean;
  /** Keep it small and built from real page data. */
  jsonLd?: object | object[] | null;
  path?: string;
  /** Adds a BreadcrumbList, e.g. [{ name: 'Rings', path: '/products?category=rings' }, { name: 'Aurora Ring' }]; Home comes first on its own. */
  breadcrumbs?: { name: string; path?: string }[] | null;
}

function breadcrumbLd(items: { name: string; path?: string }[]) {
  const origin = window.location.origin;
  const all = [{ name: 'Home', path: '/' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      // the last crumb is the page itself
      ...(c.path || i === all.length - 1 ? { item: new URL(c.path || window.location.pathname, origin).href } : {}),
    })),
  };
}

export function useSeo({ title, description, image, type = 'website', noindex = false, jsonLd = null, path, breadcrumbs = null }: SeoOptions = {}) {
  const blocks = [...(Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : []), ...(breadcrumbs?.length && !noindex ? [breadcrumbLd(breadcrumbs)] : [])];
  const json = blocks.length ? JSON.stringify(blocks.length === 1 ? blocks[0] : blocks) : '';
  useEffect(() => {
    const fullTitle = title ? `${title} · ${SITE}` : `${SITE} — Fine Jewellery at Today's Metal Rate`;
    const desc = (description || DEFAULT_DESC).replace(/\s+/g, ' ').trim().slice(0, 160);
    const url = absolute(path || window.location.pathname);
    document.title = fullTitle;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', absolute(image) || absolute('/luxejewelsHome.jpg'));
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', desc);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (noindex) { if (canonical) canonical.remove(); }
    else if (url) {
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
      canonical.href = url;
    }

    let ld = document.getElementById('seo-jsonld') as HTMLScriptElement | null;
    if (json) {
      if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'seo-jsonld'; document.head.appendChild(ld); }
      // "<" can't appear raw inside a script tag
      ld.textContent = json.replace(/</g, '\\u003c');
    } else if (ld) ld.remove();
  }, [title, description, image, type, noindex, json, path]);
}

export default useSeo;
