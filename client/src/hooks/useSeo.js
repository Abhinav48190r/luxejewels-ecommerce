// Per-page SEO: <title>, description, Open Graph / Twitter cards, canonical link,
// robots (noindex for private pages) and optional JSON-LD structured data.
import { useEffect } from 'react';

const SITE = 'LuxeJewels';
const DEFAULT_DESC = "Fine jewellery priced live at today's gold and silver rate — rings, earrings, necklaces, bridal sets and more.";

const setMeta = (attr, key, content) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (content == null || content === '') { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', content);
};

const absolute = (url) => {
  if (!url) return null;
  try { return new URL(url, window.location.origin).href; } catch { return null; }
};

/**
 * useSeo({ title, description, image, type, noindex, jsonLd, path })
 * Pass `null` title to keep the default. Keep `jsonLd` small and built from real page data.
 */
export function useSeo({ title, description, image, type = 'website', noindex = false, jsonLd = null, path } = {}) {
  const json = jsonLd ? JSON.stringify(jsonLd) : '';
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

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (noindex) { if (canonical) canonical.remove(); }
    else {
      if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
      canonical.href = url;
    }

    let ld = document.getElementById('seo-jsonld');
    if (json) {
      if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'seo-jsonld'; document.head.appendChild(ld); }
      // "<" can't appear raw inside a script tag
      ld.textContent = json.replace(/</g, '\\u003c');
    } else if (ld) ld.remove();
  }, [title, description, image, type, noindex, json, path]);
}

export default useSeo;
