import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle, injectMeta } from './preview.ts';

const SHELL = `<!doctype html>
<html lang="en">
  <head>
    <title>LuxeJewels — Fine Jewellery</title>
    <meta name="description" content="Site wide" />
    <meta property="og:title" content="Site wide" />
    <meta property="og:image" content="/luxejewelsHome.jpg" />
    <meta property="og:site_name" content="LuxeJewels" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body><div id="root"></div></body>
</html>`;

const API = 'https://api.test/api';
const product = { name: 'Aurora "Halo" Ring <b>', slug: 'aurora-ring', shortDescription: 'A halo ring in rose gold.', basePrice: 58150, images: [{ url: 'https://res.cloudinary.com/x/a.jpg', altText: 'Aurora ring' }] };

const fakeFetch = (routes: Record<string, () => Response>) => (async (input: string | URL | Request) => {
  const u = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const hit = routes[u];
  if (!hit) return new Response('not found', { status: 404 });
  return hit();
}) as typeof fetch;

const base = { 'https://shop.test/index.html': () => new Response(SHELL) };

test('a product page carries its own preview tags', async () => {
  const f = fakeFetch({ ...base, [`${API}/products/aurora-ring`]: () => Response.json({ success: true, data: product }) });
  const r = await handle(new Request('https://shop.test/products/aurora-ring'), { apiUrl: API }, f);
  const body = await r.text();
  assert.equal(r.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(body, /<title>Aurora &quot;Halo&quot; Ring &lt;b&gt; · LuxeJewels<\/title>/);
  assert.match(body, /property="og:title" content="Aurora &quot;Halo&quot; Ring &lt;b&gt; · LuxeJewels"/);
  assert.match(body, /property="og:image" content="https:\/\/res.cloudinary.com\/x\/a.jpg"/);
  assert.match(body, /property="og:type" content="product"/);
  assert.match(body, /product:price:amount" content="58150"/);
  assert.match(body, /rel="canonical" href="https:\/\/shop.test\/products\/aurora-ring"/);
  // the site-wide versions are gone, the rest of the head stays
  assert.equal((body.match(/property="og:title"/g) || []).length, 1);
  assert.equal((body.match(/name="description"/g) || []).length, 1);
  assert.doesNotMatch(body, /Site wide/);
  assert.match(body, /og:site_name/);
  assert.match(body, /<div id="root"><\/div>/);
  assert.match(r.headers.get('cache-control') || '', /s-maxage=300/);
});

test('an unknown piece or a down API still serves the page', async () => {
  const r1 = await handle(new Request('https://shop.test/products/nope'), { apiUrl: API }, fakeFetch(base));
  assert.equal(r1.status, 200);
  assert.match(await r1.text(), /Site wide/);
  const down = fakeFetch({ ...base, [`${API}/kits/x`]: () => { throw new Error('ECONNREFUSED'); } });
  const r2 = await handle(new Request('https://shop.test/kits/x'), { apiUrl: API }, down);
  assert.equal(r2.status, 200);
  assert.match(await r2.text(), /Site wide/);
});

test('a set uses its "from" price', async () => {
  const kit = { name: 'Bridal Set', slug: 'bridal', basePrice: 1, pricing: { from: 99000 }, images: [] };
  const f = fakeFetch({ ...base, [`${API}/kits/bridal`]: () => Response.json({ data: kit }) });
  const body = await (await handle(new Request('https://shop.test/kits/bridal'), { apiUrl: API }, f)).text();
  assert.match(body, /product:price:amount" content="99000"/);
  assert.match(body, /og:description" content="Bridal Set — a set from LuxeJewels/);
  assert.doesNotMatch(body, /og:image"/);
});

test('robots.txt names the full sitemap address and keeps private pages out', async () => {
  const r = await handle(new Request('https://shop.test/robots.txt'), { apiUrl: API }, fakeFetch({}));
  const t = await r.text();
  assert.match(t, /Sitemap: https:\/\/shop.test\/sitemap.xml/);
  for (const p of ['/admin', '/account', '/checkout', '/wishlist']) assert.match(t, new RegExp(`Disallow: ${p}\\n`));
});

test('sitemap is passed through from the API', async () => {
  const xml = '<?xml version="1.0"?><urlset></urlset>';
  const r = await handle(new Request('https://shop.test/sitemap.xml'), { apiUrl: `${API}/` }, fakeFetch({ [`${API}/seo/sitemap.xml`]: () => new Response(xml) }));
  assert.equal(r.status, 200);
  assert.equal(await r.text(), xml);
  assert.match(r.headers.get('content-type') || '', /application\/xml/);
  const down = await handle(new Request('https://shop.test/sitemap.xml'), { apiUrl: API }, fakeFetch({}));
  assert.equal(down.status, 503);
});

test('injectMeta leaves a page without a head alone apart from the title', () => {
  assert.equal(injectMeta('<p>x</p>', { title: 't', description: 'd', url: 'u' }), '<p>x</p>');
});
