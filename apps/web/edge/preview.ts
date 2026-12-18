// Runs on Vercel before the storefront (see /middleware.ts). Link previews (WhatsApp, Facebook,
// X, LinkedIn) and search engines read the first HTML without running JavaScript, so:
// - /products/:slug and /kits/:slug get that piece's title, description, image and price
//   written into index.html;
// - /robots.txt names the sitemap with the site's full address;
// - /sitemap.xml is passed through from the API.
// Any failure falls back to the plain page, so the storefront always loads.

export interface PreviewEnv {
  /** e.g. https://api.example.com/api */
  apiUrl: string;
}
type Fetch = typeof fetch;

const SITE = 'LuxeJewels';
// preview bots wait a few seconds; a cold API that takes longer just gets the plain page
const TIMEOUT_MS = 3500;

export const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (s: string, n: number) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

export interface PageMeta {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  imageAlt?: string | null;
  type?: 'website' | 'product';
  /** rupees */
  price?: number | null;
}

/** Writes the page's own tags into index.html, replacing the site-wide ones. */
export function injectMeta(html: string, m: PageMeta): string {
  const tags = [
    `<meta name="description" content="${escapeAttr(m.description)}" />`,
    `<link rel="canonical" href="${escapeAttr(m.url)}" />`,
    `<meta property="og:type" content="${m.type || 'website'}" />`,
    `<meta property="og:title" content="${escapeAttr(m.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(m.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(m.url)}" />`,
    ...(m.image ? [`<meta property="og:image" content="${escapeAttr(m.image)}" />`, `<meta name="twitter:image" content="${escapeAttr(m.image)}" />`] : []),
    ...(m.image && m.imageAlt ? [`<meta property="og:image:alt" content="${escapeAttr(m.imageAlt)}" />`] : []),
    `<meta name="twitter:title" content="${escapeAttr(m.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(m.description)}" />`,
    ...(m.price && m.price > 0
      ? [`<meta property="product:price:amount" content="${Math.round(m.price)}" />`, `<meta property="product:price:currency" content="INR" />`]
      : []),
  ].join('\n    ');
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(m.title)}</title>`)
    // drop the site-wide versions of the tags written below
    .replace(/[ \t]*<meta\s+(?:name="(?:description|twitter:(?:title|description|image))"|property="og:(?:type|title|description|url|image(?::alt)?)")[^>]*>\s*\n?/gi, '')
    .replace(/[ \t]*<link\s+rel="canonical"[^>]*>\s*\n?/gi, '')
    .replace(/<\/head>/i, `    ${tags}\n  </head>`);
}

const ROBOTS = `# LuxeJewels
User-agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /checkout
Disallow: /cart
Disallow: /wishlist
Disallow: /invoice
Disallow: /report
Disallow: /login
Disallow: /register
`;

async function getJson(fetchImpl: Fetch, url: string): Promise<Record<string, unknown> | null> {
  const r = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'application/json' } });
  if (!r.ok) return null;
  const j = (await r.json()) as { data?: Record<string, unknown> };
  return j.data ?? null;
}

const absolute = (u: unknown, origin: string) => {
  if (typeof u !== 'string' || !u) return null;
  try { return new URL(u, origin).href; } catch { return null; }
};

function metaFor(kind: 'products' | 'kits', d: Record<string, unknown>, url: string, origin: string): PageMeta {
  const name = String(d.name || '');
  const images = Array.isArray(d.images) ? (d.images as { url?: string; altText?: string }[]) : [];
  const first = images[0];
  const price = Number(kind === 'kits' ? ((d.pricing as { from?: number } | undefined)?.from ?? d.basePrice) : d.basePrice);
  const what = kind === 'kits' ? 'set' : 'piece';
  const fallback = `${name} — a ${what} from ${SITE}, priced live at today's metal rate.`;
  return {
    title: `${name} · ${SITE}`,
    description: clip(String(d.shortDescription || d.description || fallback), 160),
    url,
    image: absolute(first?.url, origin),
    imageAlt: first?.altText || name,
    type: 'product',
    price: Number.isFinite(price) ? price : null,
  };
}

const html = (body: string, cache: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache } });

export async function handle(request: Request, env: PreviewEnv, fetchImpl: Fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  const api = env.apiUrl.replace(/\/+$/, '');

  if (url.pathname === '/robots.txt') {
    return new Response(`${ROBOTS}\nSitemap: ${url.origin}/sitemap.xml\n`, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    });
  }

  if (url.pathname === '/sitemap.xml') {
    if (!api) return new Response('Sitemap not configured', { status: 404 });
    try {
      const r = await fetchImpl(`${api}/seo/sitemap.xml`, { signal: AbortSignal.timeout(TIMEOUT_MS * 2) });
      if (!r.ok) throw new Error(String(r.status));
      return new Response(await r.text(), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } });
    } catch {
      return new Response('Sitemap unavailable', { status: 503, headers: { 'Retry-After': '300' } });
    }
  }

  const m = /^\/(products|kits)\/([^/]+)\/?$/.exec(url.pathname);
  const shell = await fetchImpl(new URL('/index.html', url.origin).href);
  const page = await shell.text();
  if (!m || !api || request.method !== 'GET') return html(page, 'public, max-age=0, must-revalidate');

  const kind = m[1] as 'products' | 'kits';
  try {
    const d = await getJson(fetchImpl, `${api}/${kind}/${m[2]}`);
    if (!d || !d.name) return html(page, 'public, max-age=0, must-revalidate');
    const canonical = `${url.origin}/${kind}/${encodeURIComponent(String(d.slug || decodeURIComponent(m[2]!)))}`;
    // shared caches may keep it briefly; the page itself always loads today's price
    return html(injectMeta(page, metaFor(kind, d, canonical, url.origin)), 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  } catch {
    return html(page, 'public, max-age=0, must-revalidate');
  }
}
