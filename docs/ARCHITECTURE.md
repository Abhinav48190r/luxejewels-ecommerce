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
| Pricing | `packages/shared/src/pricing` (engine) + `src/pricing` (master store, rate feed, reprice) | The engine turns a master + spec + selection into a price with no I/O; `src/pricing` loads the master and saves results | Put DB or network calls in the engine |

ESLint fails the build when a file outside `src/repositories` (and `src/config`) imports Prisma, statically or with `import()`. Every service, controller, route and job goes through a repository.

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
- Rates, percentages and factors are `Decimal` too (`0003_money_decimal`). The ones the pricing code reads as numbers are converted back to plain numbers on read in `src/config/numberFields.ts`, so API responses keep their shape. A column that moves from `Float` to `Decimal` is added there.

## Product listing and search

- `GET /api/products` takes the filters (`category`, `metalType`, `stone`, `occasion`, `readyToShip`, `minPrice`, `maxPrice`…), a `sort`, and either `page` or `cursor`. `meta.nextCursor` is the id to pass for the next page; it is `null` on the last page. Every sort ends with the product id, so cursor pages never skip or repeat a product.
- `GET /api/products/facets` returns each filter value with the number of live products that match it. The counts use the same conditions as the listing, so a facet count always equals the listing total for that filter.
- Search (`productRepository.searchIds`) uses PostgreSQL full-text search plus trigram similarity (`pg_trgm`, migration `0005_search_trigram`). Every word of the query must match, either as a full-text word or as a close spelling of a word in the product name or category; a full SKU also matches. With no sort chosen, results are ranked by relevance. Known limit: two swapped letters ("neckalce") are not caught.
- Every listing card carries `stock`: `ready` (some active variant has real stock), `made-to-order` (only the made-to-order marker, `MADE_TO_ORDER_STOCK`) or `out`. It uses the same rule as the `readyToShip` filter, so the "Ready to ship" badge, the filter and its facet count always agree.
- A product's "from" price is cached in `Product.basePrice`. `pricing/reprice.js` recomputes it for every product after any rate or master-table change.

## Storefront shell

- The header's mega menu, mobile drawer and the gold-rate chip read `apps/web/src/lib/storefront.ts`. It asks `/products/facets`, `/collections` and `/pricing/today` once per page load and shares the answer, and it leaves out categories, occasions and collections with no live products.
- Search keeps the last 6 searches in this browser only (`luxe-recent-searches`).
- Newsletter sign-ups (`/api/newsletter`) are stored in `NewsletterSubscriber`. Signing up always gets the same answer, so the form can't reveal who subscribes. Unsubscribing keeps the row with `unsubscribedAt`, as a record of when consent was withdrawn. Staff with the Customers module see the list and export it as CSV (cells that a spreadsheet would run as a formula are prefixed with `'`).
- `components/common/Modal.tsx` renders into `document.body` through a portal. A modal opened from inside a product card must not sit inside the card, or the card's full-size link catches the clicks meant for the dialog.
- The certificate download link on a product page is shown only for `http`/`https` URLs.
- Guests can save to the wishlist. Their product and set ids live in this browser (`luxe-guest-wishlist`, up to 50) and `POST /api/wishlist/guest` turns them into cards with today's prices, leaving out hidden pieces. On sign-in `POST /api/wishlist/merge` adds them to the account (already-saved and hidden ones are skipped) and the browser copy is cleared. This mirrors the guest bag in `CartContext`.
- Reviews: whole stars only; the comment is trimmed before the 10-character minimum is checked. "Verified buyer" means an order with the piece that is paid, or delivered (cash on delivery), and not cancelled or refunded. `GET /api/reviews/product/:id` also returns the signed-in shopper's own review as `meta.mine` (sent with `Cache-Control: private, no-store`), so the page offers Edit and Delete instead of a second review.
- `GET /api/collections/:slug` returns the collection and its live counts only; its pieces and sets come from `/products?collection=` and `/kits?collection=`. An archived or empty collection, and an archived category, answer 404 even from a saved link.
- Info pages (About, FAQ, Contact, Size guide, Care, Sustainability, Certifications, Press) are edited in Admin → Pages (Content module). `@luxe/shared/content` holds the slugs, the built-in text (shown until a page is edited, and what Reset goes back to) and a small markup: `##`/`###` headings, `- ` lists, `**bold**`, `[text](url)`. `ContentBlocks` renders the parsed blocks as React elements and never as HTML; links may only go to `/…`, `http(s)`, `mailto:` or `tel:`. The FAQ page's `###` questions become `FAQPage` structured data.
- The contact form (`POST /api/contact`, 5 per 15 minutes per IP in production) stores a `ContactMessage` and mails the store address from Settings. Nothing is mailed to the address typed into the form, so the form can't be used to send mail to someone else; a hidden `website` field catches bots. Staff work through Admin → Messages (Customers module).
- Cookie consent: Admin → Settings → Analytics takes a Google Tag Manager ID. With no ID there is no banner and no tag. With one, `lib/consent.ts` sets Google Consent Mode v2 to "denied", and loads Tag Manager only after the shopper allows analytics or marketing in the banner; taking consent back reloads the page. The choice lives in this browser (`luxe-consent`) and can be changed from "Cookie settings" in the footer.
- `/middleware.ts` (Vercel Routing Middleware, logic in `apps/web/edge/preview.ts`) writes each product's and set's title, description, image and price into the first HTML, so link previews and crawlers that don't run JavaScript see the right page. It also serves `/robots.txt` with the sitemap's full address and passes `/sitemap.xml` through from the API. It reads `API_URL` (or `VITE_API_URL`) at runtime; if the API is slow or down, the plain page is served.
- Images: `lib/images.ts` asks Cloudinary (`w_…,c_limit,q_auto,f_auto`) and Unsplash for the width a slot needs and builds a `srcset` from 320 to 1600 px. `OptimizedImage` uses it, lazy-loads unless `priority`, and decodes off the main thread.
- The grievance officer is a settings section (`grievance`), shown in the footer and on `/grievance` as the Consumer Protection (E-Commerce) Rules 2020 require.

## Orders and stock

- Placing an order is one transaction (`orderRepository.place`): the order, its first history entry, the stock, the coupon use and emptying the bag. If anything fails, nothing is kept.
- Stock is taken with a conditional update (`stockQuantity >= qty`), so two orders can never both take the last piece; the loser gets `409 OUT_OF_STOCK`.
- How a product is sold is set in the product form (`pricingSpec.sell`: `mto`, `ready` or `both`, plus `makeDays`). `mto` variants hold the stock marker `MADE_TO_ORDER_STOCK`; `ready` ones hold a real count and sell out; `both` ones hold a real count with `ProductVariant.madeToOrder` set, so they are made once the count can't cover a line. A line is never split. `stockState` in `packages/shared/src/catalogue.ts` is the one rule; `takeStock` applies it inside the order transaction.
- Inventory owns the count. Saving the product form sends changes (`readyChanges`, +2 or -1), never totals, so a piece sold while the form was open stays sold.
- `services/deliveryService.js` tells the product page, quote, bag and checkout whether a piece is ready, made to order or sold out, and in how many days it arrives: shipping days from Settings, plus the making days when it has to be made. The order's `estimatedDelivery` is the slowest line, set after the stock is taken. Sets have no making time yet.
- Every stock change is written to the `StockMove` ledger: `ORDER` (taken), `CANCEL` (given back), `ADJUST` (Admin → Inventory, or the product form), `IMPORT` (CSV). A cancel gives back exactly what the order's `ORDER` moves took.
- A cancel changes the status only if the order is still cancellable, in the same write, so two cancels can't both restore stock. It also gives the coupon use back.
- Coupons: one set of rules (`services/couponRules.ts`) for the bag, the coupon check and the chat assistant. Refusals carry a reason code (`COUPON_INVALID`, `COUPON_NOT_STARTED`, `COUPON_EXPIRED`, `COUPON_USED_UP`, `COUPON_PER_USER`, `COUPON_MIN_ORDER`). The use is counted in the order transaction only while uses are left, and `perUserLimit` caps orders per customer (cancelled orders don't count).
- Free shipping is judged on the goods value after the coupon.
- Order numbers are `ORD-YYYYMMDD-XXXXXX` (6 random characters); a clash is retried.
- A refund is sent only for a cancelled order, and only in full for now.

## Order status, invoices and mails

- `@luxe/shared/orderRules` is the one transitions table for the API and the admin UI. Early steps may be skipped, but an order is `DELIVERED` only after `SHIPPED`, and `SHIPPED` needs a courier and a tracking (AWB) number. A status change is applied only if the order is still in the status it was checked against (409 otherwise), so shipping and cancelling at the same moment can't both happen.
- The tax invoice is issued in the same transaction that packs the order (or ships it, if packing was skipped). Numbers are `LJ/26-27/000001`, consecutive within the April to March year (`InvoiceCounter`, row-locked), so a failed change leaves no gap. The whole document (`@luxe/shared/invoice`) is stored in `Invoice.document` and shown as stored: later changes to the GSTIN or address don't alter it. A packed order that is cancelled keeps its number, with `cancelledAt` set.
- `GET /api/orders/:id/invoice` (own orders, 404 otherwise) and `/api/admin/orders/:id/invoice` return the invoice, or an order summary without a number before it is packed. Orders shipped before invoices were stored get one the first time it is opened.
- Customers are mailed when an order is placed (cash on delivery) or paid (online), shipped, delivered, cancelled, and for each processed refund (`services/orderMailService.ts`). Mails go out after the change is saved and can't undo it.
- Sets have no stock of their own (they are made to order), so low-stock alerts cover pieces only.

## Bag and checkout

- A bag line holds 1–10 of one piece (`CART_MAX_QTY`); adding the same piece and choices again adds to that line, capped at 10. Every bag change (`add`, `PUT`, `DELETE`) answers with the whole bag, priced again.
- A guest's bag lives in the browser (`luxe-guest-bag`). On sign-in `POST /api/cart/merge` adds it to the account in one call, running each line through the same checks as adding it by hand; `meta.failed` lists the lines left out and why.
- The address book holds up to 10 addresses (`MAX_ADDRESSES`). An edit is checked as the whole address it produces, so leaving out `country` can't skip the PIN and mobile checks. Deleting the default makes the newest remaining address the default.
- A signed-in shopper's chosen address, coupon and payment method survive a reload (this tab, `luxe-checkout-choice`). A remembered cash-on-delivery choice switches to online payment if the bag is now over the cash limit.
- PAN: an order above ₹2,00,000 needs the buyer's PAN or a Form 60 declaration (Income Tax Rule 114B; `@luxe/shared/pan`). It is checked in the order service, encrypted with AES-256-GCM (`lib/panCrypto.ts`, key `PAN_ENCRYPTION_KEY`) and kept in `OrderPan`, apart from `Order`, so it never travels with order data. Staff see the last 4 characters and the name; `decryptPan` is for tax filings with the key. Smaller orders don't keep a PAN even if one is sent. Production refuses PAN orders without the key; development derives one from `JWT_SECRET`.
- The gift slip hides prices unless the shopper sending a gift chose to show them.

## Payments and refunds

- Every "Pay" (and every retry) creates a Razorpay order, kept as a `PaymentAttempt`. A payment captured on any attempt of the order is matched to it, by the checkout page's verify or by the webhook, whichever comes first; the other is a no-op.
- `POST /api/webhooks/razorpay` is trusted only when `X-Razorpay-Signature` (HMAC-SHA256 of the raw body with `RAZORPAY_WEBHOOK_SECRET`) matches; each event id is handled once (`WebhookEvent`). Handled: `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`. Without the secret the endpoint answers 503.
- Money that arrives for an order cancelled meanwhile is kept and the order waits for a refund (`paymentStatus = REFUND_PENDING`). A second payment for an order already paid is refunded automatically.
- Cancelling a paid order sets `REFUND_PENDING`. An admin approves the refund (all that is left, or part of it) in the order's Online payment panel. Each refund is a `Refund` row, reserved under a row lock on the payment so two clicks can't send the same money twice. Razorpay usually answers "processed" at once; otherwise `refund.processed` finishes it. Partly refunded → `PARTIALLY_REFUNDED`; fully → `REFUNDED` (payment and order).
- A refund made in the Razorpay dashboard arrives by webhook and is recorded too.
- Card-testing guard: placing an order is limited per customer (5 per 10 minutes) and per IP (20 per hour) in production (`ORDER_LIMIT_PER_USER`, `ORDER_LIMIT_PER_IP`); starting and verifying a payment are limited per IP. No CAPTCHA yet.
- Cash on delivery is never allowed for ₹2,00,000 or more (Income Tax Act s.269ST); the limit in Settings is 1–1,99,999. `services/codRules.js` has the hook where M6's COD OTP will go.
- A customer asking about another customer's order or payment gets 404, the same as for an order that doesn't exist.

## Errors

- **Throw `AppError` for expected failures.** It lives in `src/lib/errors.ts`; use the helpers such as `badRequest`, `notFound` and `conflict`.
- **Response shape.** The error middleware answers `{ success: false, code, message, errors? }` with the right status.
- **Older code still works.** `new Error(msg)` with a `statusCode` property is still understood while modules move over.
- **Unexpected errors** are logged with their stack and answer `500 Internal server error`. Details appear only when `DEBUG_ERRORS=true` and never in production.

## Logging

- **Use the logger, not `console`.** Import `logger` from `src/lib/logger.ts`. Inside a request, use `req.log`, which carries the request id.
- **Output format.** Production writes JSON lines; development writes one readable line per event.
- **Masking.** Before anything is written, these are masked:
  - passwords, tokens, PAN, phone and email;
  - auth and cookie headers;
  - secret query values such as `?token=`.
- **Request ids.** Every response carries `X-Request-Id`. A caller can send its own id to trace a request across systems.

## Feature flags

Optional modules ship switched off and are turned on in **Admin → Settings → Modules**. The current modules are Bespoke Studio, Gold Scheme, gift cards and returns.

- **Where they live.** The list is in `@luxe/shared/features`, and the values are stored with the store settings in each environment's database.
- **Guarding routes.** Wrap a module's routes with `requireFeature("<key>")`, which answers 404 while the module is off.
- **Storefront.** It reads the flags from `GET /api/settings`.

## Staff roles and permissions (RBAC)

Every staff member (user with role `ADMIN`) has one **staff role**. A role grants `read` or `write` per module; write includes read.

- **Modules and built-in roles.** Both are defined in `@luxe/shared/permissions`. Migration `0002_staff_roles` creates the six built-in roles from PRD section 4 and makes everyone who was an admin an Owner.
- **The owner role.** It has every permission and cannot be edited. Only owners manage staff and roles, so nobody can grant themselves more access. At least one active owner must remain.
- **Enforcement.** `requireAdmin` looks the request up in `src/config/adminAccess.ts`, which maps a path prefix to a module. GET needs read; other methods need write. A staff route with no rule is open to owners only.
- **Checks.** `tests/adminAccess.test.js` fails if any staff route in `docs/openapi.json` has no rule, and `tests/api/api/rbac.mjs` checks the permission matrix end to end.
- **Admin UI.** Login, `/auth/me` and session refresh return `user.access` (`isOwner`, `roleName`, `permissions`), which the UI uses to show only the allowed modules. The API still checks every request.
- **Adding a route.** Add a rule to `adminAccess.ts` in the same change. Changes to a role apply on the staff member's next request.

## API documentation

- **Source.** `src/docs/openapi.ts` builds an OpenAPI 3.1 document from the routes Express actually mounts, including each operation's access level.
- **Where to get it.** It is served at `GET /api/docs/openapi.json` (admins only in production) and written to `docs/openapi.json` by `npm run docs:openapi`.
- **CI.** CI fails when the committed file is stale.
- **Next step.** Request and response schemas are added as routes move to shared Zod schemas (M1).

## Tests

- **Unit tests** use Node's built-in runner (`node --test`), so no extra framework is needed. They live in `apps/api/tests/*.test.js`.
- **API suites** in `tests/api` run against a real API and a fresh database. See `tests/api/README.md`.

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
4. **Shared rules go in `packages/shared`.** Anything both apps need (validation, constants, pure calculations) lives there instead of being copied. For example, address rules are in `@luxe/shared/address`, the pricing engine in `@luxe/shared/pricing/engine`, paise-safe money helpers in `@luxe/shared/money`, the CGST/SGST/IGST split in `@luxe/shared/tax` and the gallery alt text rule in `@luxe/shared/images`.
5. **Web requests go through `apps/web/src/lib/api.ts`.** It sends the CSRF header and refreshes the session once on a 401. In TypeScript code, use the typed helpers (`apiGet<T>`, `apiPost<T>`…) with the response envelope from `@luxe/shared/api`, and `errorMessage(e)` for the text to show when a request fails.
6. **Pages render inside an error boundary** (`components/common/ErrorBoundary.tsx`) in both layouts, so a crash in one page keeps the header and a way back. Unknown addresses show `pages/NotFoundPage.tsx` (marked `noindex`).

## Security conventions (already in place; keep them)

- **Sessions:** httpOnly cookies (`lj_at` 15 min, `lj_rt` 7 days, rotating).
  - Any non-GET request authenticated by cookie must send `X-CSRF: 1`.
  - A password or email change ends every other session.
- **Prices:** always computed on the server; the API ignores prices sent by a client.
- **Ownership:** every customer-owned record (orders, invoices, addresses, alerts) is loaded with the owner in the query; another user's id gets 404.
- **Uploads:** checked for type and size, and written only to dedicated Cloudinary folders.
