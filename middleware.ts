// Vercel Routing Middleware for the storefront: link previews for products and sets,
// robots.txt and the sitemap. The logic lives in apps/web/edge/preview.ts (tested there).
// Needs API_URL (or VITE_API_URL) in the Vercel project settings, e.g. https://api.example.com/api.
import { handle } from './apps/web/edge/preview';

export const config = { matcher: ['/products/:slug', '/kits/:slug', '/robots.txt', '/sitemap.xml'] };

export default function middleware(request: Request) {
  return handle(request, { apiUrl: process.env.API_URL || process.env.VITE_API_URL || '' });
}
