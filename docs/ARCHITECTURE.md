# Architecture

This document is for developers and AI coding agents working in this repository. It covers where code lives and the rules it follows.

## Monorepo

| Workspace | Package | Runs as |
|---|---|---|
| `apps/web` | `@luxe/web` | Vite SPA (storefront + admin) |
| `apps/api` | `@luxe/api` | Node 22.18+ process, `.ts` files run directly (type stripping, no build step) |
| `packages/shared` | `@luxe/shared` | Imported as source by both apps (`@luxe/shared/<module>`) |

There is one `package-lock.json` at the root, and dependency `overrides` live in the root `package.json`.

## API layers

```
request → routes → controllers → services → repositories → Prisma → PostgreSQL
                                     ↘ pricing/ (pure engine, no I/O)
```

| Layer | Folder | Does | Must not |
|---|---|---|---|
| Routes | `src/routes` | URL + method, middleware (auth, permission, validation) | Contain logic |
| Controllers | `src/controllers` | Read the request, call a service, shape the HTTP response | Query the database |
| Services | `src/services` | Business rules, transactions, calls to integrations | Know about `req`/`res` |
| Repositories | `src/repositories` | All database access | Contain business rules |
| Pricing | `src/pricing` | Price calculation from the master + inputs | Touch the DB or network (the store in `masterStore` is the exception) |

ESLint warns when a file outside `src/repositories` (and `src/config`) imports Prisma. That warning becomes an error once the existing services are split (milestone M1).

## Configuration

- `apps/api/src/config/env.ts` validates every environment variable with Zod at start-up and exits with a list of problems.
- Code imports `env` from there and never reads `process.env` directly.
- In production the API refuses a missing or example `JWT_SECRET`, or one shorter than 48 characters.

## Database

- The schema is `apps/api/prisma/schema.prisma`.
- Changes go through migrations:
  - `npx prisma migrate dev --name <change>` locally.
  - `npm run db:migrate:deploy` in CI, staging and production.
- `0001_baseline` is the schema as it stood when migrations were introduced.
- Money is stored as `Decimal`, never float. Orders keep a full price snapshot, so invoices never change after the fact.

## Health

| Endpoint | Meaning |
|---|---|
| `GET /health` | The process is up |
| `GET /ready` | The database answers within 2 s and the pricing master is loaded; returns 503 otherwise |

## TypeScript migration rules

1. **New files are TypeScript.**
   - API: `.ts`, with relative imports keeping the `.ts` extension.
   - Web: `.tsx`/`.ts`.
2. **The API may only use erasable syntax** (no `enum`, `namespace` or constructor parameter properties), because Node strips types rather than compiling them. `tsconfig` enforces this.
3. **Move one module at a time.** For each move:
   - keep its exports the same;
   - run `npm run typecheck`, `npm run lint`, `npm test` and the API suites;
   - commit.
4. **Shared rules go in `packages/shared`.** Anything both apps need (validation, constants, pure calculations) lives there instead of being copied. For example, address rules are in `@luxe/shared/address`.

## Security conventions (already in place; keep them)

- **Sessions:** httpOnly cookies (`lj_at` 15 min, `lj_rt` 7 days, rotating).
  - Any non-GET request authenticated by cookie must send `X-CSRF: 1`.
  - A password or email change ends every other session.
- **Prices:** always computed on the server; the API ignores prices sent by a client.
- **Ownership:** every customer-owned record (orders, invoices, addresses, alerts) is loaded with the owner in the query; another user's id gets 404.
- **Uploads:** checked for type and size, and written only to dedicated Cloudinary folders.
