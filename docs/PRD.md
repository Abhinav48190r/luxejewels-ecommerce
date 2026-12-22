# LuxeJewels Platform Rebuild — Product Requirements Document

| | |
|---|---|
| **Version** | 0.1 (Draft) |
| **Status** | In Review |
| **Author** | Wire Wings product team |
| **Date** | 16 December 2026 |
| **Stakeholders** | Product owner (Wire Wings), engineering, design, QA, client contact (store owner) |
| **Companion document** | Scope of Work (commercial; kept private, not in this repository) |
| **Readers** | The build team and an AI coding agent. Every requirement has a stable ID and a testable acceptance criterion. |

### Change log
| Version | Date | Author | Change |
|---|---|---|---|
| 0.1 | 2026-12-16 | Wire Wings | Initial draft from the PRD interview (rebuild of the existing LuxeJewels codebase) |

---

## 1. Overview

LuxeJewels is a direct-to-consumer fine-jewellery storefront and admin system for the Indian market, where every price is calculated live from the day's metal rate. A working version already exists, with live pricing, guest checkout, GST invoices, photo reviews and 330+ automated API checks. However, its code is plain JavaScript with uneven structure, and it is not packaged for repeatable deployment.

This release rebuilds the same product on a typed, layered, monorepo architecture with CI/CD, staging and production environments. It also adds two new revenue modules: a **Bespoke Studio** (custom designs) and a **Gold Savings Scheme**.

The goals are twofold:
- Give Wire Wings a production-grade jewellery product it can re-skin for new clients.
- Give a client store measurable conversion and operational gains within 90 days of launch.

## 2. Problem statement & background

**Shoppers don't trust buying fine jewellery online.** Indian buyers browse on their phones but complete high-value purchases in the showroom because of three doubts:

| Doubt | What the shopper asks |
|---|---|
| **Price** | "Is this today's gold rate? What am I paying for making charges and GST?" |
| **Size** | "Will this ring fit? I can't return a resized ring." |
| **Look** | "How will this look on me?" |

**Small jewellers can't run a live-priced store.** Gold moves daily. Without an engine that reprices the catalogue from one rate, a jeweller either:
- sells at stale prices (margin loss when gold rises), or
- re-types prices by hand every morning.

**The existing codebase isn't ready to sell or scale (why now).** The current LuxeJewels build proves the features work, but:
- The client is JavaScript with mixed concerns, and the API has business logic spread across routes, controllers and services.
- There are no shared types between client and server.
- Tests live outside a standard structure (moved into `qa/` only recently).
- There is no staging environment and no repeatable deployment.

Before Wire Wings can demo it to clients or hand it to another developer, it needs an industry-standard structure.

*Evidence and baseline:*
- QA audit of 4 Dec 2026: 28 issues, 25 fixed.
- Re-test: 332 API checks and 41 browser workflow steps passing.
- No production traffic yet, so conversion baselines are industry estimates (see §3).

## 3. Goals & success metrics

### Goals
1. **Primary (business):** deliver a re-skinnable, production-grade jewellery commerce product for Wire Wings' client pipeline.
2. **Primary (client):** raise online revenue by converting mobile browsers into buyers.
3. **Secondary (client):** remove daily manual operations (pricing, stock checks, reminders, reports).
4. **Secondary (engineering):** a codebase a new developer or AI agent can change safely, with automated verification on every change.

### Success metrics
All targets are *proposed*. Baselines are industry estimates until the client store has 30 days of data (see Open Question 1).

| Goal | Metric | Baseline | Target | By |
|---|---|---|---|---|
| 2 | Product-page → order conversion | 0.8–1.2% (industry) | ≥ 1.5% | 90 days after GA |
| 2 | Checkout completion (started → paid) | — | ≥ 60% | 90 days after GA |
| 2 | Average order value | — | ≥ ₹25,000 | 90 days after GA |
| 2 | Abandoned bags recovered by reminder | 0% | ≥ 8% | 90 days after GA |
| 2 | Gold Scheme enrolments | 0 | ≥ 200 | 6 months after module launch |
| 2 | Bespoke requests reaching an approved quote | — | ≥ 25% | 90 days after module launch |
| 3 | Time from rate change to all prices updated | manual | < 5 min | at GA |
| 3 | Manual price edits per day | daily | 0 | at GA |
| 4 | CI test pass rate on `main` | — | 100% | every merge |
| 4 | Production uptime | — | ≥ 99.5% monthly | from GA |
| 4 | Product page LCP on mobile 4G (p75) | — | ≤ 2.5 s | at GA |
| Guardrail | Orders charged below cost (metal value discounted) | 0 | 0 | always |
| Guardrail | Payment captured without a matching order | 0 | 0 | always |

## 4. Target users & personas

The product has **three co-equal key personas**.

**Tie-break rule:** when their needs conflict, the option that keeps the **mobile checkout path shortest** wins, because all three buy mostly on phones.

| Persona | Who | Context & tech comfort | Job to be done | Pain today |
|---|---|---|---|---|
| **Priya — self & gift buyer** | 28–40, working professional in a metro or tier-2 city | 80% mobile, pays by UPI, uses Instagram for discovery | "Buy a ₹15k–₹1.5L piece for myself or as a gift without visiting a store." | Can't verify the gold rate or making charges, unsure of ring size, can't see it on herself, worried about authenticity |
| **The bridal family** | A family buying for a wedding, budget ₹1L–₹5L+ | Several people browse on phones and one pays, often on EMI | "Assemble a matching bridal set within budget and track it to the wedding date." | Sets are priced opaquely, components come in different sizes, delivery date anxiety |
| **The gold-scheme saver** | Salaried saver putting aside ₹2k–₹10k a month | Mobile, prefers auto-debit | "Save monthly towards jewellery and redeem at maturity with a benefit." | Paper passbooks, in-store-only schemes, no view of grams accumulated |

**Secondary users (admin roles):**

| Role | Main tasks |
|---|---|
| Owner / Super admin | Everything; staff management |
| Store manager | Orders, refunds, inventory, coupons, reviews |
| Pricing manager | Rates, approvals, Master Panel |
| Bespoke designer | Quotes, CAD stages |
| Scheme executive | Enrolments, in-store instalments, redemption |
| Support executive | Read orders and customers, chat |

## 5. Scope

### In scope (this release)
- Rebuild of every existing storefront and admin capability on the new architecture (§7.1 Platform).
- All **Must** and **Should** requirements in §7.
- **Could** requirements: Bespoke Studio, Gold Savings Scheme, gift cards and the returns/exchange portal. These ship behind feature flags in Release 3.
- Staging and production environments, CI/CD, monitoring and backups.

### Out of scope / non-goals
| Non-goal | Why |
|---|---|
| Hindi or any regional-language UI | Dropped by the product owner; all code and copy stay in English |
| Native mobile app (iOS/Android) | The PWA covers install and offline; an app is a separate project |
| B2B / wholesale portal | Different buyer, pricing and credit rules — separate initiative |
| ERP or physical-showroom inventory sync | No ERP selected; the client sells online-first |
| Multi-currency or international shipping | India-only launch; GST logic assumes Indian delivery |
| Real-photo AR try-on | Current try-on uses a drawn overlay; camera AR needs a vendor SDK and 3D assets |
| Moving the storefront to Next.js / server rendering | Considered and deferred (Open Question 2); SEO is covered by structured data and a sitemap |

## 6. User stories & journeys

### User stories (epic level)
- **US-01** As Priya, I want to see how a price is made up (metal, making, stones, GST), so that I trust it reflects today's rate.
- **US-02** As Priya, I want to find my ring size at home, so that I order the right size the first time.
- **US-03** As Priya, I want to preview a piece on my own photo, so that I can judge how it looks before paying.
- **US-04** As Priya, I want to check out without creating an account until I pay, so that buying takes as few screens as possible.
- **US-05** As a gift buyer, I want gift wrap, a card message and a slip without prices, so that the recipient never sees what I paid.
- **US-06** As Priya, I want an email when a piece drops to my target price, so that I can buy at the price I want.
- **US-07** As the bridal family, I want to configure each part of a set (size, metal) and see one live total, so that we stay within budget.
- **US-08** As the bridal family, I want to track the order to delivery with a GST invoice, so that we can plan around the wedding date.
- **US-09** As a saver, I want to enrol in a monthly plan with auto-pay and see grams accumulated in a passbook, so that I know exactly what I've saved.
- **US-10** As a saver, I want to redeem my matured balance against any piece at checkout, so that the plan turns into jewellery.
- **US-11** As a customer, I want to upload my own design and receive a priced quote, so that I can commission a bespoke piece online.
- **US-12** As the pricing manager, I want rates to update every morning and big moves to wait for my approval, so that prices are current but never wrong by surprise.
- **US-13** As the store manager, I want alerts for low stock and idle bags, so that I act before sales are lost.
- **US-14** As the owner, I want GST-ready sales reports in Excel, so that my accountant files returns without rework.

### Key journeys
1. **Gift purchase on mobile (Priya)**
   Instagram ad → product page → *Find my ring size* → picks metal, colour and size → reads the price breakdown → **Buy now** → enters delivery details as a guest → reaches payment and signs in or registers (details and bag kept) → ticks *This order is a gift*, writes a message → pays by UPI → success page → downloads the GST invoice; the gift slip goes in the box.
2. **Bridal set (family)**
   Sets page → bridal set → sets the size and metal of each component → live total → adds to bag → returns days later via *Recently viewed* → applies a coupon → pays on card EMI → tracks Packed → Shipped (courier + AWB) → Delivered.
3. **Gold scheme (saver)**
   Scheme page → picks ₹5,000/month for 11 months → PAN verified → sets up UPI AutoPay → each month the passbook shows the amount and grams at that day's rate → at maturity, adds a piece to the bag and the scheme balance applies at checkout.
4. **Morning operations (pricing and store manager)**
   09:30 automatic rate fetch → gold moved 4% → held for approval → pricing manager approves → all prices update within 5 minutes and open price alerts fire → store manager fulfils yesterday's orders (tracking required to mark shipped) → low-stock email arrives → updates stock by CSV import after the preview.

## 7. Functional requirements

Conventions:
- **Shall** = mandatory.
- **Priority** uses MoSCoW: **M**ust, **S**hould, **C**ould.
- *AC* = acceptance criterion.
- *Admin* = the management counterpart.
- Requirements marked ✅ already exist in the current build and must be carried over with their tests passing.

### 7.1 Platform & architecture (rebuild)
| ID | Requirement | Pri |
|---|---|---|
| FR-P01 | The codebase **shall** be a single monorepo with three workspaces: `apps/web` (storefront + admin), `apps/api`, `packages/shared` (types, Zod schemas, pricing types, order-status rules). | M |
| FR-P02 | All application code **shall** be TypeScript with `strict` mode on; `tsc --noEmit` **shall** pass in CI. | M |
| FR-P03 | The API **shall** follow the layering *route → controller → service → repository*; only repositories **shall** import the Prisma client. | M |
| FR-P04 | Request and response shapes **shall** be defined once as Zod schemas in `packages/shared` and used by both API validation and the web client. | M |
| FR-P05 | The pricing engine **shall** be a pure module with no database or network access, covered by unit tests for every price component. | M |
| FR-P06 | Configuration **shall** come only from environment variables validated at start-up; the API **shall** refuse to start in production with a missing or example secret. ✅ | M |
| FR-P07 | ESLint and Prettier **shall** run in CI; a lint error **shall** fail the build. | M |
| FR-P08 | Database changes **shall** use versioned Prisma migrations (`prisma migrate`), not `db push`, from Release 1 onward. | M |
| FR-P09 | The API **shall** publish an OpenAPI 3 document generated from the shared schemas at `/api/docs`. | S |
| FR-P10 | Feature flags **shall** gate Bespoke Studio, Gold Scheme, gift cards and returns, and be switchable per environment without a deploy. | M |

*AC (FR-P03):* Given the API source, When a lint rule scans imports, Then no file outside `repositories/` imports `@prisma/client`.

### 7.2 Catalogue, discovery & search
| ID | Requirement | Pri |
|---|---|---|
| FR-C01 | The storefront **shall** list products and sets with a live "From ₹" price from the pricing engine. ✅ | M |
| FR-C02 | Listing filters **shall** support multi-select category, metal, purity, colour, stone type, occasion, ready-to-ship and a price range, all combinable. ✅ | M |
| FR-C03 | Sorting **shall** offer Newest, Price low→high, Price high→low, Popularity, Top rated. ✅ | M |
| FR-C04 | Search **shall** return suggestions after 2 characters within 300 ms (p95) and a results page with filters. ✅ | M |
| FR-C05 | A collection with no live product or set **shall** be hidden from the storefront. ✅ | S |
| FR-C06 | Each product page **shall** show up to 4 "Complete the look" pieces from other categories and the sets that contain the piece. ✅ | S |
| FR-C07 | The storefront **shall** remember the last 12 viewed products and sets on the device and show them on the home, product and set pages. ✅ | S |

*Admin:* category, collection, catalogue-list and banner managers (FR-A05).

### 7.3 Live pricing engine & Master Panel
| ID | Requirement | Pri |
|---|---|---|
| FR-PR01 | Every price (listing, quote, bag, order, invoice) **shall** come from the server-side engine; the API **shall** ignore any price sent by a client. ✅ | M |
| FR-PR02 | Price **shall** = metal rate for purity × net weight + wastage % + making charge + Σ stone value + other charges (stone setting work is priced inside the making charge) + GST (3%). ✅ | M |
| FR-PR03 | Purity rate **shall** = base rate ÷ base purity % × purity % × (1 + premium %) × (1 + purity adjustment %). ✅ | M |
| FR-PR04 | Making-charge rules **shall** support per-gram, % of metal and flat modes; the most specific rule (product → purity → type → default) **shall** apply. ✅ | M |
| FR-PR05 | A minimum-margin guard **shall** block coupons that would push the making charge below the configured floor. ✅ | M |
| FR-PR06 | Coupons **shall** reduce making charges only, never metal or stone value. ✅ | M |
| FR-PR07 | Metal weight **shall** scale with size using the size-weight factors. ✅ | M |
| FR-PR08 | The order **shall** store a full price snapshot; later rate changes **shall not** alter an existing order or invoice. ✅ | M |
| FR-PR09 | When source = "Rate API", the system **shall** fetch the base rate daily at the configured time. ✅ | S |
| FR-PR10 | A fetched or typed rate that moves more than the alert % **shall** be held for approval, and prices **shall** stay unchanged until approved. ✅ | M |
| FR-PR11 | Every rate change **shall** be written to the rate history with old value, new value, source and user. ✅ | M |
| FR-PR12 | After an approved rate change, cached listing prices **shall** refresh and open price alerts **shall** be re-checked within 5 minutes. ✅ | M |

*AC (FR-PR10):* Given alert % = 3 and gold at ₹68,432, When the feed returns ₹1,20,252, Then the rate is pending, product prices are unchanged, and the admin sees Approve/Reject.
*Admin:* Master Panel — rates, purities, colours, stone grids, making matrix, size charts, jewellery types, price simulation (FR-A02).

### 7.4 Product page & confidence tools
| ID | Requirement | Pri |
|---|---|---|
| FR-D01 | The product page **shall** let the shopper choose metal/purity, colour, size and stone; the price **shall** update within 300 ms of a choice (p95 API time). ✅ | M |
| FR-D02 | The product page **shall** show a price breakdown: metal, wastage, making (incl. stone setting), stones, other charges, GST. ✅ | M |
| FR-D03 | **Ring sizer:** after a one-time card calibration, a ring-diameter slider **shall** return US and Indian sizes, and "Choose size" **shall** select the nearest offered size. ✅ | S |
| FR-D04 | **Ring sizer:** a paper-strip circumference in mm **shall** return the same result. ✅ | S |
| FR-D05 | **Photo try-on:** the shopper **shall** place a drawing of the piece in the selected metal colour on their own photo, move, resize and rotate it, and save a PNG; the photo **shall not** be uploaded. ✅ | S |
| FR-D06 | **Rate chart:** the product page **shall** show the metal's daily base rate for the last 30 days, built only from recorded rate changes. ✅ | S |
| FR-D07 | **Price alert:** a guest (by email) or customer **shall** set a target below today's price and above 50% of it; one email **shall** be sent when the price reaches the target. ✅ | S |
| FR-D08 | Every price-alert email **shall** include a one-click stop link that works without sign-in. ✅ | S |

*Admin:* alerts are visible to customers in My Account; the Email Log records each alert email (FR-A11).

### 7.5 Sets
| ID | Requirement | Pri |
|---|---|---|
| FR-S01 | A set **shall** have components (e.g. necklace + earrings), each with its own metal, size and stone options, priced together as one line. ✅ | M |
| FR-S02 | Adding a set to the bag **shall** add all components as one bag line with a combined breakdown. ✅ | M |

*Admin:* Set Builder (FR-A04).

### 7.6 Reviews
| ID | Requirement | Pri |
|---|---|---|
| FR-R01 | A signed-in customer **shall** post one review per product with 1–5 stars, an optional title and a 10–2,000-character comment. ✅ | S |
| FR-R02 | A review **shall** accept up to 3 photos (JPG/PNG/WebP, ≤ 5 MB each), stored only via the review upload. Other URLs **shall** be rejected. ✅ | S |
| FR-R03 | A review **shall** show "Verified buyer" when its author has a paid order containing the product. ✅ | S |
| FR-R04 | The review list **shall** show the star breakdown and a "With photos" filter. ✅ | S |

*Admin:* review moderation — deleting a review **shall** also delete its photos from storage (FR-A09).

### 7.7 Bag & checkout
| ID | Requirement | Pri |
|---|---|---|
| FR-K01 | Quick Add **shall** let the shopper choose metal, colour, size and quantity from a listing and add to the bag without leaving the page. ✅ | M |
| FR-K02 | A guest **shall** reach checkout and enter delivery details without an account; sign-in **shall** be required only to pay, and the bag and details **shall** be kept across sign-in. ✅ | M |
| FR-K03 | After sign-in from checkout, the guest's address **shall** be saved to the account exactly once. ✅ | M |
| FR-K04 | The address form **shall** require a 10-digit Indian mobile and a 6-digit PIN code. ✅ | M |
| FR-K05 | Payment **shall** support Razorpay (UPI, cards, net banking, wallets, EMI) and COD up to the configured limit. ✅ | M |
| FR-K06 | The order total **shall** be computed by the server; a verified Razorpay signature **shall** be required before an order is marked paid. ✅ | M |
| FR-K07 | Coupons **shall** apply only for signed-in customers and show the reason when they cannot apply. ✅ | M |
| FR-K08 | **Gift mode** **shall** add gift wrap, a card message (≤ 250 characters) and a price-free slip. ✅ | S |
| FR-K09 | The mini bag **shall** show the amount needed for free shipping. ✅ | S |
| FR-K10 | Refreshing the checkout page while signed in **shall not** redirect to the bag. ✅ | M |
| FR-K11 | Gift cards **shall** be redeemable at checkout as partial or full payment. | C |
| FR-K12 | A matured Gold Scheme balance **shall** be redeemable at checkout (see FR-G06). | C |

*AC (FR-K02):* Given a guest with one item, When they press "Continue — sign in to pay" with valid details, Then they reach the sign-in page with their email prefilled. After sign-in they return to checkout with the address saved and selected and the bag merged.

### 7.8 Orders, invoices, refunds & returns
| ID | Requirement | Pri |
|---|---|---|
| FR-O01 | Order status **shall** follow Placed → Confirmed → Packed → Shipped → Delivered; "Shipped" **shall** require a tracking number. ✅ | M |
| FR-O02 | Stock **shall** be reserved in the same transaction that creates the order and returned on cancellation. ✅ | M |
| FR-O03 | A customer **shall** cancel before dispatch; a cancelled paid order **shall** become "Refund pending" until an admin approves the Razorpay refund. ✅ | M |
| FR-O04 | The customer and admin **shall** open a printable GST tax invoice: HSN 7113, CGST + SGST within the state, IGST otherwise, amount in words, round-off. ✅ | M |
| FR-O05 | A gift order **shall** offer a price-free gift slip. ✅ | S |
| FR-O06 | A customer **shall** only see their own orders and invoices (others return 404). ✅ | M |
| FR-O07 | Shipment creation, AWB and tracking **shall** sync with Shiprocket. | S |
| FR-O08 | A customer **shall** request a return within the policy window; the admin **shall** approve or reject it and refund or credit exchange value. | C |

### 7.9 Account & authentication
| ID | Requirement | Pri |
|---|---|---|
| FR-U01 | Sessions **shall** use httpOnly cookies: a 15-minute access token and a rotating 7-day refresh token. ✅ | M |
| FR-U02 | Re-using a replaced refresh token **shall** end every session of that user. ✅ | M |
| FR-U03 | A password or email change **shall** invalidate every other session immediately (millisecond-accurate), including one started in the same second. ✅ | M |
| FR-U04 | Five wrong passwords **shall** lock the account for 15 minutes; failed sign-ins **shall** be rate-limited per IP. ✅ | M |
| FR-U05 | Forgot password **shall** email a 6-digit code valid for 10 minutes and 5 attempts; the reply **shall** not reveal whether the email exists. ✅ | M |
| FR-U06 | Changing the login email **shall** require the current password. ✅ | M |
| FR-U07 | Cookie-authenticated state-changing requests **shall** require the `X-CSRF: 1` header. ✅ | M |
| FR-U08 | My Account **shall** show orders, addresses, wishlist, price alerts, bespoke requests and the gold plan. | M |
| FR-U09 | A customer **shall** download their personal data and request account deletion (DPDP). | M |

### 7.10 Bespoke Studio (Could · Release 3, feature-flagged)
| ID | Requirement | Pri |
|---|---|---|
| FR-B01 | A customer **shall** submit a design request with up to 5 files (JPG/PNG/PDF, ≤ 10 MB each) plus type, metal, stone, budget, size and required-by date. | C |
| FR-B02 | A customer **shall** book a consultation slot (video or in-store) from available slots and receive email + SMS confirmation. | C |
| FR-B03 | The designer **shall** send a quote priced by the pricing engine with attached renders. | C |
| FR-B04 | The customer **shall** approve a quote and pay the configured advance % online. | C |
| FR-B05 | The request **shall** show its stage (Received → Quoted → Approved → CAD → Casting → Setting → Ready → Shipped) to the customer. | C |

*Admin:* Bespoke Kanban board with quote builder, attachments, advance tracking and messages (FR-A07).

### 7.11 Gold Savings Scheme (Could · Release 3, feature-flagged)
| ID | Requirement | Pri |
|---|---|---|
| FR-G01 | A customer **shall** enrol in a plan of configured duration with an instalment ≥ the configured minimum. | C |
| FR-G02 | Enrolment **shall** require a verified PAN. | C |
| FR-G03 | Instalments **shall** be collected by UPI AutoPay / e-NACH mandate via Razorpay Subscriptions. | C |
| FR-G04 | Each instalment **shall** credit grams = amount ÷ that day's 22K rate, shown in a passbook with date, amount and grams. | C |
| FR-G05 | Staff **shall** record in-store instalments, which appear in the same passbook. | C |
| FR-G06 | At maturity, the balance (plus the configured bonus) **shall** be redeemable at checkout; early closure **shall** follow the configured rules without bonus. | C |
| FR-G07 | Scheme money **shall** be reported separately from sales revenue. | C |

*Admin:* plan setup, enrolments with KYC status, due/overdue queue, redemptions, scheme reports (FR-A08).

### 7.12 Admin panel
| ID | Requirement | Pri |
|---|---|---|
| FR-A01 | Dashboard **shall** show revenue, orders, AOV and new customers against the previous period, plus pending approvals, low stock and idle-bag value. ✅ | M |
| FR-A02 | Master Panel **shall** manage every pricing input in §7.3, with a price simulation that uses unsaved edits. ✅ | M |
| FR-A03 | Product editor **shall** cover options, weights, sizes, stone positions, images, SEO fields, flags and HUID. ✅ | M |
| FR-A04 | Set builder **shall** create sets from components. ✅ | M |
| FR-A05 | Catalogue managers **shall** cover categories, collections, banners and store lists; deletion **shall** archive, not destroy. ✅ | M |
| FR-A06 | Inventory **shall** show stock per SKU, flag items at or below their own alert level, export CSV/Excel, and import CSV with a line-by-line preview; import **shall** apply only when the file has no errors. ✅ | M |
| FR-A07 | Bespoke board (see 7.10). | C |
| FR-A08 | Gold scheme management (see 7.11). | C |
| FR-A09 | Review moderation **shall** remove a customer's review and its photos. ✅ | S |
| FR-A10 | Abandoned bags **shall** list signed-in customers' bags idle ≥ 1 hour with live value. Reminders **shall** go automatically after 24 h, at most once per 72 h, never twice for the same untouched bag, and never after opt-out. ✅ | S |
| FR-A11 | Email Log **shall** list every outgoing email with status; secrets (reset codes) **shall** be masked. ✅ | S |
| FR-A12 | Sales report **shall** accept a preset or a custom date range (≤ 366 days) and export Excel, CSV and printable PDF with CGST/SGST/IGST per order. ✅ | S |
| FR-A13 | Settings **shall** hold store details, GSTIN, shipping fee and threshold, delivery days, payment toggles and the COD limit. ✅ | M |
| FR-A14 | The Activity Log **shall** record who changed what and when for every admin write. ✅ | M |
| FR-A15 | Staff roles **shall** restrict modules per the role table in §4; a role without access **shall** receive 403. | M |
| FR-A16 | Low-stock email **shall** go to the store when an order takes an item to its alert level. ✅ | S |
| FR-A17 | Coupon manager **shall** create percentage or flat coupons with minimum order, usage limit and validity dates. ✅ | M |
| FR-A18 | Gift-card manager **shall** issue cards, show balances and record redemptions. | C |

### 7.13 SEO, PWA & communications
| ID | Requirement | Pri |
|---|---|---|
| FR-E01 | Each storefront page **shall** set a title, description, canonical URL and Open Graph tags; private pages **shall** be `noindex`. ✅ | S |
| FR-E02 | Product and set pages **shall** emit Product JSON-LD with price in INR and rating. ✅ | S |
| FR-E03 | `sitemap.xml` **shall** list live products, sets, categories and collections. ✅ | S |
| FR-E04 | The site **shall** be installable (manifest + icons); offline navigation **shall** show the cached shell or an offline page; API responses **shall never** be cached by the service worker. ✅ | S |
| FR-E05 | Transactional emails **shall** cover order placed, shipped, delivered, refund, password code, price alert, bag reminder and low stock. | M |
| FR-E06 | Order and scheme SMS/WhatsApp updates **shall** be sent via MSG91 after DLT registration. | S |

## 8. Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Performance | Product page Largest Contentful Paint ≤ 2.5 s at p75 on mobile 4G. |
| NFR-02 | Performance | API p95 latency ≤ 500 ms for catalogue, bag and order reads; price quote p95 ≤ 300 ms. |
| NFR-03 | Scalability | Sustain 1,000 concurrent users and 500 orders/day with p95 latency within 20% of NFR-02. |
| NFR-04 | Scalability | Support 2,000 products/sets and 50,000 customers without schema change. |
| NFR-05 | Reliability | ≥ 99.5% monthly uptime; daily database backups kept 30 days; restore tested once per release. |
| NFR-06 | Reliability | Payment capture and order creation **shall** be idempotent; a retried request **shall not** create a second order. |
| NFR-07 | Security | TLS 1.2+ everywhere; HSTS, CSP, X-Content-Type-Options and Referrer-Policy headers on every response. |
| NFR-08 | Security | Card data **shall** never reach LuxeJewels servers (Razorpay hosted checkout; PCI-DSS SAQ-A scope). |
| NFR-09 | Security | Zero known high/critical vulnerabilities in dependencies at release (`npm audit --audit-level=high` passes in CI). |
| NFR-10 | Security | Passwords hashed with bcrypt (cost ≥ 10); secrets only from environment variables; JWT secret ≥ 48 random characters in production. |
| NFR-11 | Security | Uploads accept only image/PDF types within size limits and are stored in dedicated folders; other URLs are rejected. |
| NFR-12 | Privacy (DPDP Act 2023) | Consent captured at sign-up and for marketing emails; data export and deletion requests completed within 30 days; only data needed for orders, KYC and tax retained. |
| NFR-13 | Compliance (KYC/AML) | PAN verified for scheme enrolment and for orders at or above the regulatory cash/PAN threshold; KYC documents encrypted at rest. |
| NFR-14 | Compliance (tax) | Invoices meet GST rules (GSTIN, HSN, place of supply, tax split). |
| NFR-15 | Accessibility | Customer pages meet WCAG 2.1 AA: contrast ≥ 4.5:1 for text, tap targets ≥ 44×44 px, visible focus, labelled controls, one h1 per page. |
| NFR-16 | Compatibility | Latest two versions of Chrome, Safari, Edge and Firefox; layouts from 360 px wide with no horizontal scroll. |
| NFR-17 | Localization | English only, INR only, India only. |
| NFR-18 | Maintainability | CI runs type-check, lint, unit tests, the API suites on a fresh database, and dependency audit on every push; merges to `main` require green CI. |
| NFR-19 | Observability | Errors reported to a monitoring service with release tags; structured request logs without personal data; uptime checks on `/health`. |
| NFR-20 | Test coverage | Pricing engine ≥ 90% line coverage; every Must requirement has at least one automated check. |

## 9. UX & design

- **Design system:** the existing Swiss-style system.
  - Inter typeface, warm off-white page (#FAFAF9), obsidian text, a single antique-gold accent (#A16207).
  - 4 px control radius, light theme by default with a dark theme toggle.
  - Tokens live in `apps/web/src/styles` and are reused, not duplicated.
- **Reference build:** the current LuxeJewels site is the functional and visual reference for every carried-over screen.
- **Flows to design fresh** (Figma, before build): Bespoke Studio (request, consultation, quote approval, tracking) and Gold Scheme (enrol, KYC, mandate, passbook, redemption), plus their admin screens.
- **Copy rules:**
  - English only.
  - Plain sentences, sentence case.
  - Prices always with ₹ and Indian digit grouping.
  - Errors say what to do next (e.g. "PIN code must be 6 digits").

## 10. Assumptions, constraints & dependencies

### Assumptions (testable)
- A1: The client holds a valid GSTIN, BIS registration and a live Razorpay account before Release 2.
- A2: The client supplies product photos and gross/net weights for every SKU before Release 2 data entry.
- A3: The client's CA/legal team approves the Gold Scheme terms before Release 3 enables the flag.
- A4: At least 70% of traffic is mobile (verify in GA4 within 30 days of GA).

### Constraints
| Type | Constraint |
|---|---|
| Hard | Stack: React + Vite (web), Express (API), Prisma + PostgreSQL, TypeScript everywhere |
| Hard | No Hindi or other non-English text in code or UI |
| Hard | India-only: INR, GST, Indian addresses |
| Hard | Timeline ~16–17 weeks (per SOW) |
| Soft | Hosting: Vercel (web) + Render or AWS (API) + managed PostgreSQL |
| Soft | Free rate APIs (gold-api.com, exchangerate-api) until the client provides an MCX/IBJA feed |

### Dependencies
| Dependency | Owner | Needed by |
|---|---|---|
| Razorpay live activation (KYC takes 1–2 weeks) | Client | Release 2 |
| Shiprocket account and pickup address | Client | Release 2 |
| Domain, DNS and hosting accounts | Client | Release 1 staging |
| DLT registration for SMS templates | Client | Before FR-E06 |
| PAN verification vendor contract (IDfy/Zoop) | Client | Release 3 |
| Rate API availability | Third party | Ongoing (fallback: manual rate) |

## 11. Risks & mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Rate API outage or wrong value | Med | High | Manual rate fallback; approval lock on moves above alert %; rate history audit |
| TypeScript migration introduces regressions | Med | High | Migrate module by module; the 332-check API suite and 41 browser steps run on every PR; no feature work merged on a red build |
| Gold Scheme regulatory exposure | Med | High | Legal review before the flag goes on; module can slip to a later release without blocking GA |
| Scope creep during build | High | Med | MoSCoW list is the contract; new items go through a change request |
| Remote database latency | Med | Med | Caching, indexes on hot filters, start-up cache warm-up, connection pooling |
| Payment edge cases (double capture, webhook delays) | Low | High | Idempotent order creation (NFR-06), signature verification, reconciliation report |
| Client assets late (photos, weights) | Med | Med | Prerequisite list in week 1; demo catalogue keeps staging usable |

## 12. Release plan

| Release | Weeks | Content | Exit criteria |
|---|---|---|---|
| **R1 — Foundation + Must** | 1–9 | Monorepo + TypeScript + layering (FR-P01–P10); every **Must** requirement migrated; staging live | All Must ACs pass in CI on a fresh DB; staging UAT signed off |
| **R2 — Should + GA** | 10–13 | All **Should** requirements; Shiprocket; transactional email/SMS; production deploy | NFR-01, NFR-02, NFR-09 met on production; public launch (GA) |
| **R3 — Could (flagged)** | 14–17 | Bespoke Studio, Gold Scheme, gift cards, returns — first as a beta for selected customers, then for everyone | Legal sign-off (Gold Scheme); beta with ≥ 20 real users without a P1 defect |

**Rollout mechanics:**
- Every Could module ships behind a feature flag (FR-P10).
- Production deploys run only from a green `main`.
- Database migrations run before the app release, and each one is backward-compatible for a single release.

## 13. Open questions

| # | Question | Owner | Needed by |
|---|---|---|---|
| 1 | Confirm success-metric targets once 30 days of real traffic exist | Product owner + client | 30 days after GA |
| 2 | Move the storefront to Next.js (server rendering) in a later release? | Product owner | Before R2 planning |
| 3 | Commercial terms for the SOW | Product owner | Before client proposal |
| 4 | Gold Scheme terms: duration, bonus instalment, early-closure rules | Client + CA | Before R3 |
| 5 | In whose name will SMS DLT registration be done? | Client | Before FR-E06 |
| 6 | Approve or reject the pending gold rate (₹68,432 → ₹1,20,252) in the demo store | Product owner | Before the next demo |
| 7 | Which monitoring vendor (e.g. Sentry) and log retention period? | Engineering | R1 week 2 |
| 8 | Return/exchange policy window and exchange-value rules | Client | Before R3 |

## 14. Appendix

### Glossary
| Term | Meaning |
|---|---|
| **Purity** | Gold fineness: 24K (99.9%), 22K (91.6%), 18K (75%), 14K (58.5%), 9K (37.5%); silver 999/925; platinum 950 |
| **Base rate** | Price per unit (10 g gold, kg silver, g platinum) of the base purity, from which every other purity is derived |
| **Wastage / VA** | Value addition: a % of metal value charged for metal lost in making |
| **Making charge** | Labour charge, per gram, % of metal or flat |
| **HUID** | 6-character Hallmark Unique ID engraved under BIS hallmarking |
| **HSN 7113** | GST classification code for jewellery |
| **CGST / SGST / IGST** | GST split: within the same state (1.5% + 1.5%) vs inter-state (3%) |
| **AWB** | Air waybill / courier tracking number |
| **DLT** | TRAI registration required to send SMS templates in India |
| **DPDP Act** | Digital Personal Data Protection Act, 2023 (India) |
| **MoSCoW** | Must / Should / Could / Won't priority scheme |

### References
- Scope of Work — commercial scope (private).
- `qa/README.md` — automated API suites (16 suites, 332 checks).
- `.github/workflows/ci.yml` — CI pipeline.
- QA audit and tracker (4 Dec 2026) — 28 issues, 25 fixed.
