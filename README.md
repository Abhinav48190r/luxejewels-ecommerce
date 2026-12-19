# LuxeJewels

LuxeJewels is a fine-jewellery storefront and admin panel for the Indian market. Every price is calculated live from the day's metal rate, so the catalogue reprices itself when gold moves.

- **Storefront:**
  - Live price breakdown (metal, wastage, making, stones, GST).
  - Product and set pages, Quick Add and guest checkout.
  - Razorpay and COD payments, gift mode and GST invoices.
  - Ring sizer, photo try-on, price alerts, rate chart, photo reviews.
  - Installable PWA.
- **Admin:**
  - Master Panel for every pricing input, with rate auto-fetch and an approval lock on big moves.
  - Product and set editors, inventory with CSV import/export, orders and refunds.
  - Abandoned bags, sales reports (Excel/CSV/PDF), email log, activity log, role-based staff access.

## Repository layout

```
apps/
  web/        React 19 + Vite 7 + Tailwind 4 — storefront and admin (same app, role-based routes)
              edge/ holds the Vercel middleware logic (link previews, robots.txt, sitemap)
  api/        Express + Prisma + PostgreSQL — REST API, pricing engine, jobs
packages/
  shared/     TypeScript types, Zod schemas and pure logic used by both apps
tests/
  api/        27 end-to-end API suites (640+ checks) — see tests/api/README.md
docs/         PRD, milestones, architecture, OpenAPI
middleware.ts Vercel Routing Middleware entry (calls apps/web/edge/preview.ts)
```

The project is an npm workspaces monorepo moving from JavaScript to TypeScript, one module at a time (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Getting started

**Requirements:** Node.js 22.18 or newer (the API runs `.ts` files directly) and PostgreSQL 14 or newer.

```bash
npm install                       # installs every workspace from the root
cp apps/api/.env.example apps/api/.env      # then fill in DATABASE_URL and JWT_SECRET
cp apps/web/.env.example apps/web/.env

npm run db:generate               # Prisma client
npm run db:migrate:deploy         # create the schema
npm run db:seed                   # base data
npm run db:seed:demo              # demo admin + customer logins

npm run dev                       # API on :5000 and storefront on :5173
```

## Scripts (run from the repo root)

| Script | What it does |
|---|---|
| `npm run dev` | API and web app together (`dev:api` / `dev:web` for one) |
| `npm run build` | Production build of the web app |
| `npm start` | Start the API |
| `npm run typecheck` | `tsc` in every workspace |
| `npm run lint` | ESLint across the repo (one config: `eslint.config.js`) |
| `npm test` | Unit tests (pricing engine) |
| `npm run test:api` | API suites against a running API (`QA_API` sets the URL) |
| `npm run db:*` | `generate`, `migrate:deploy`, `seed`, `seed:demo` |

## Quality gates

Every push runs [CI](.github/workflows/ci.yml):
- typecheck, lint, unit tests, web build and `npm audit`;
- then the 16 API suites against a fresh PostgreSQL created from the migrations.

A change merges only when CI is green.

## Documentation

- [docs/PRD.md](docs/PRD.md): product requirements, with stable IDs FR-xx and NFR-xx.
- [docs/MILESTONES.md](docs/MILESTONES.md): research, Figma screen list, development milestones.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, folders and conventions.
- [CONTRIBUTING.md](CONTRIBUTING.md): branches, commits and the definition of done.
