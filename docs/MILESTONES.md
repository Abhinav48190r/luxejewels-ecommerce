# LuxeJewels Rebuild — Pre-Project Research, Figma Screen List & Development Milestones

| | |
|---|---|
| **Version** | 0.1 (Draft) |
| **Date** | 16 December 2026 |
| **Source documents** | Scope of Work (commercial; kept private), [`PRD.md`](./PRD.md) (requirement IDs FR-xx / NFR-xx) |
| **Readers** | Designer (Figma list), developers and AI coding agent (milestones), PM (summary + flags) |

**How to read this document**
- Every Figma row (`F-Uxx`, `F-Axx`) and dev task (`D-m.nn`) traces to a SOW section and, where one exists, a PRD requirement ID.
- **Carry-over (CO)** marks a task that already exists in the current JavaScript build. For these, the work is to port the feature to the new TypeScript and layered structure, and the existing QA checks must keep passing. **New** marks a feature built from scratch.

### Change log
| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-12-16 | First breakdown from SOW v1 + PRD v0.1 |

---

# STEP 0 — Pre-Project Research

**Product profile (Pass 1):**

| Item | Detail |
|---|---|
| Industry | Fine jewellery D2C e-commerce |
| Product type | Storefront + admin + pricing engine |
| Market | India only (INR, GST) |
| Stack | React 18 / Vite 7 / Tailwind 4 + Express + Prisma + PostgreSQL, moving to TypeScript monorepo |
| Payment phases | 6 (20/15/20/20/15/10) |
| Timeline phases | 7 (≈16–17 weeks) |

## 0A. Design Research Summary

The design direction is already decided and partly built (Swiss / minimal system). Use the guidance below for the new screens and for keeping the system consistent.

**Typography**
- Keep **Inter** for UI and body text, using weights 400/500/600.
- The jewellery sector usually pairs a serif display face with a sans body (Tanishq, CaratLane, Mejuri). The chosen Swiss direction deliberately uses a single sans family. Get extra weight from size and letter-spacing instead of adding a serif.
- Type scale:
  - Body: 16 / 24.
  - Small: 14 / 20.
  - Captions: 12 / 16, uppercase with +0.08em tracking for eyebrow labels.
  - H1: 40–48 desktop, 28–32 mobile.
- Prices use tabular numerals (`font-variant-numeric: tabular-nums`) so that breakdown columns line up.

**Colour and theme**
- Palette:
  - Page #FAFAF9.
  - Surface #FFFFFF.
  - Text #1C1917.
  - Muted #57534E. This passes 4.5:1 on #FAFAF9; check it again on tinted surfaces.
  - Single accent #A16207 (antique gold), used for primary CTAs, active filters and price emphasis only.
- Dark theme stays optional (toggle). Product photography sits on neutral #F5F5F4 tiles in both themes so that metal colour reads correctly.
- Status colours:
  - Success #15803D.
  - Warning #B45309.
  - Error #B91C1C.
  - Never use colour alone; always pair it with an icon and text.

**Motion and interaction**
- Hover: image swap to the second photo on product cards (200 ms fade); no scale on the price.
- PDP: pinch/scroll zoom on images, swipeable gallery on mobile, sticky "Add to bag" bar under 768 px.
- Loading: skeleton cards for listings, a shimmer line for prices while a quote recalculates (≤ 300 ms target, so the skeleton shows only after 150 ms).
- Respect `prefers-reduced-motion`: no parallax, and fades only.

**Layout**
- 12-column grid, 1280 px max content width, 24 px gutters on desktop and 16 px on mobile.
- Listings: 2 columns on mobile, 3 on tablet, 4 on desktop.
- PDP: gallery 7/12 and info 5/12 on desktop, stacked on mobile.
- Generous whitespace (64–96 px section spacing) signals a premium tier, and dense information goes into collapsible panels such as the price breakdown and specs.

**Reference patterns (Indian leaders)**

| Brand | Pattern |
|---|---|
| CaratLane | Price breakdown in an expandable panel, "Try at home", 15-day returns badge near the CTA |
| Tanishq | Gold-rate ticker in the header, "Encircle" scheme pages, store locator, hallmark badges |
| BlueStone | "Lifetime exchange" trust row, video consultation CTA on the PDP |
| Mejuri (global reference) | Minimal grid, large photography, short copy |

Adopt the **trust row** (BIS hallmark, certified diamonds, lifetime exchange, free insured shipping) directly under the PDP price.

## 0B. Feature Field Research

Conditional fields are marked **[C: condition]**.

| Entity | Fields (type, rule) |
|---|---|
| **Product** | `name` str 3–120 req · `slug` str unique · `typeId` FK req · `categoryId` FK req · `description` text ≤ 5,000 · `metalOptions[]` (metalId, purityIds[], colourIds[]) req ≥ 1 · `netWeight` dec(8,3) g req > 0 · `grossWeight` dec ≥ net · `wastagePct` dec 0–30 · `sizes[]` **[C: type.hasSize — rings, bangles, chains]** · `sizeChartId` **[C: type.hasSize]** · `stones[]` **[C: hasStones]** (stoneType, shape, sizeMm or carat, pieces, clarity **[C: diamond]**, colour **[C: diamond]**, grade **[C: gemstone]**, settingType) · `huid` str 6 alnum **[C: gold, and silver if BIS makes it mandatory]** · `certificateNo`/`lab` **[C: diamond ≥ configured carat]** · `flags` (new, bestseller, featured, readyToShip) · `seoTitle` ≤ 60 · `seoDescription` ≤ 160 · `images[]` ≥ 1 (Cloudinary id, alt req) · `status` enum draft/live/archived |
| **Set** | `name`, `slug`, `components[]` (productId, qty, overrides) ≥ 2 · `discountOnMaking%` optional · same SEO/status fields |
| **Variant / SKU** | `productId` · `metalId` · `purityId` · `colourId` · `size` **[C: hasSize]** · `stock` int ≥ 0 · `lowStockAt` int ≥ 0 · unique (product, metal, purity, colour, size) |
| **Metal rate** | `metal` enum gold/silver/platinum · `baseRate` dec(12,2) · `unit` enum 10g/kg/g · `source` enum api/manual · `status` enum live/pending/rejected · `changedBy` · `changedAt` |
| **Making rule** | `scope` enum default/type/purity/product · `scopeId` **[C: scope ≠ default]** · `mode` enum perGram/pct/flat · `value` dec ≥ 0 · `minMargin` dec |
| **Stone rate** | `kind` enum natural/lab/gemstone · `shape`, `sizeFrom`/`sizeTo` (mm or ct), `clarity` + `colour` **[C: diamond]**, `grade` **[C: gemstone]** · `unit` enum perCt/perPiece · `slabs[]` (minQty, rate) |
| **Address** | `name` 2–60 · `phone` `^[6-9]\d{9}$` · `line1` req · `line2` opt · `city` · `state` enum (36 states/UTs; drives CGST/SGST vs IGST) · `pincode` `^[1-9]\d{5}$` · `isDefault` |
| **Order** | `number` unique · `userId` · `status` enum (placed, confirmed, packed, shipped, delivered, cancelled, refund_pending, refunded) · `paymentMethod` enum razorpay/cod/giftcard/scheme · `razorpayOrderId`/`paymentId` **[C: razorpay]** · `priceSnapshot` jsonb · `placeOfSupply` · `taxSplit` · `couponCode` opt · `isGift` + `giftWrap`, `giftMessage` ≤ 250, `giftHidePrices` **[C: isGift]** · `courier`, `awb` **[C: status ≥ shipped — required]** · `panNumber` **[C: total > ₹2,00,000 — Rule 114B]** |
| **Bespoke request** | `type` · `metal`/`purity` · `stonePref` · `budgetMin`/`budgetMax` · `size` **[C: ring/bangle]** · `requiredBy` date ≥ today + 21 days · `files[]` ≤ 5 (jpg/png/pdf ≤ 10 MB) · `notes` ≤ 2,000 · `stage` enum (received → shipped) · `quote` (lineItems from engine, validUntil, advancePct) |
| **Consultation slot** | `start`, `end`, `mode` enum video/store · `capacity` · `bookedBy` · `meetingLink` **[C: video]** · `storeId` **[C: store]** |
| **Scheme plan** | `name` · `months` int 10 or 11 (must keep collection under 365 days) · `minInstalment` ≥ 1,000 · `bonus` (type: oneInstalment / pctOfMaking) · `earlyClosure` (allowedAfterMonths, bonusForfeit bool) |
| **Scheme enrolment** | `userId` · `planId` · `instalment` · `pan` (verified bool, verifiedAt, vendorRef) · `mandateId` **[C: autopay]** · `startDate` · `maturityDate` = start + months · `status` enum active/matured/closed/redeemed/defaulted · `termsVersion` + `acceptedAt` |
| **Scheme ledger entry** | `enrolmentId` · `type` enum instalment/bonus/redemption/reversal · `amount` · `rate22k` · `grams` dec(10,4) · `channel` enum autopay/online/store · `staffId` **[C: store]** · `receiptNo` **[C: store]** |
| **Gift card** | `code` 16 chars random (not guessable) · `initialValue` · `balance` derived from ledger · `expiresAt` · `issuedTo` opt |
| **Return request** | `orderId` · `items[]` · `reason` enum · `photos[]` · `type` enum return/exchange · `status` · `refundMode` **[C: return]** · `creditValue` **[C: exchange]** |

## 0C. Schema Research Summary

**Core entities:** User, Session, Address, Category, Collection, JewelleryType, Metal, Purity, Colour, Product, ProductStone, Variant(SKU), Set, SetComponent, PricingMaster (versioned JSON), RateLog, Cart/CartItem, Order/OrderItem, Payment, Refund, Coupon, CouponUse, GiftCard + GiftCardLedger, Review, PriceAlert, Wishlist, BespokeRequest, BespokeFile, Quote, ConsultationSlot, SchemePlan, SchemeEnrolment, SchemeLedger, ReturnRequest, EmailLog, ActivityLog, Staff/Role/Permission, FeatureFlag.

**Patterns to keep or adopt**
1. **Store price components, never only a total.** Order items keep the full `priceSnapshot` (metal, wastage, making, stones, setting, other, tax, rates used). This is already done; keep it.
2. **Ledgers instead of balance columns** for gift cards, scheme payments and stock moves (`StockMove`: delta, reason, refId). Balance is the sum of entries, which keeps an audit trail and makes reversal possible.
3. **SKU table separate from product.** Stock lives on the variant, not on the product.
4. **Pricing master as versioned config** (a single row with `version`). Rates are logged separately in `RateLog` for the chart and audit.
5. **Money as integer paise or `Decimal(12,2)`**, never float. Grams as `Decimal(10,4)`.
6. **Idempotency keys** on order creation and payment verification (`Order.razorpayOrderId` unique).

**Watch out for**
- Bespoke files and KYC documents in Cloudinary. KYC belongs in private S3 with signed URLs (the SOW says so).
- Scheme instalments stored on the enrolment row. Use ledger rows instead.
- Treating `size` as universal. It is conditional on the jewellery type.
- No migration history today (`db push`). Baseline a migration from the current schema before any change.

**Indexes:** `Product(status, categoryId)`, `Variant(productId)`, `Order(userId, createdAt)`, `Order(status, createdAt)`, `SchemeLedger(enrolmentId, createdAt)`, `RateLog(metal, createdAt)`, GIN on product search vector.

## 0D. Compliance & Legal Research

| Area | Obligation | Applies because | Action required |
|---|---|---|---|
| Gold scheme | Advances for goods are not "deposits" only when goods are supplied within **365 days** (Companies (Acceptance of Deposits) Rules 2014, Rule 2(1)(c)(xii)). A longer scheme risks the Banning of Unregulated Deposit Schemes Act 2019. | SOW §3E | Lock plan duration to ≤ 11 instalments with redemption before day 365. No cash-out or interest; jewellery only. Client CA/legal sign-off before launch. |
| PAN / KYC | PAN required for purchases above ₹2,00,000 (Rule 114B, now Rule 159 of IT Rules 2026), whatever the payment mode. | Bridal orders can exceed ₹2L | Checkout asks for PAN (or Form 60) when the total exceeds ₹2,00,000, verified via IDfy/Zoop. |
| Cash limit | Cash receipts of ₹2,00,000 or more are barred (s.269ST); the penalty falls on the jeweller. | COD + in-store scheme payments | COD limit hard-capped below ₹2L in settings validation. In-store scheme receipts are limited per transaction. |
| Hallmarking | BIS hallmark + 6-digit HUID mandatory for gold jewellery sold (turnover above ₹40L). Silver HUID status changed in 2025; verify. | Product data | HUID field required for gold products and shown on the PDP and invoice. |
| GST | 3% on jewellery (HSN 7113), 5% on making when it is a job-work service; CGST+SGST or IGST by place of supply; e-invoicing if turnover > ₹5 Cr. | Invoices | Tax split by state; confirm e-invoice (IRN) need with the client's CA. |
| Data privacy | DPDP Act 2023 + DPDP Rules 2025 (notified Nov 2025). Notice, consent and 72-hour breach reporting apply from about **May 2027**. | Customer PII, PAN | Build consent capture, data export and deletion now (FR-U09); breach runbook; PAN encrypted at rest. |
| Accessibility | No Indian e-commerce mandate yet, but WCAG 2.1 AA is committed in the PRD (NFR-15). | PRD | Axe checks in CI + manual screen-reader pass before GA. |
| Consumer protection | Consumer Protection (E-Commerce) Rules 2020: seller details, return/refund/exchange policy, grievance officer with name and contact, price break-up including taxes, country of origin. | All storefront | Footer/legal pages + grievance officer page; acknowledge complaints within 48 h. |
| Payments | PCI-DSS SAQ-A when using Razorpay hosted Checkout. RBI e-mandate: AFA above ₹15,000 per debit for UPI AutoPay. | Checkout, scheme | Keep hosted checkout. Instalments above ₹15,000 need a customer PIN each month, so communicate this in the UI. |
| SMS | TRAI DLT: entity, header and template registration before any commercial SMS. | MSG91 | Start DLT in week 1 (7–10 business days in total). |
| Cookies | No specific Indian cookie law; DPDP consent covers tracking pixels. | GA4/Meta Pixel | Consent banner gating marketing tags (GTM consent mode). |

## 0E. Competitor & Market Research

| Competitor | Tier | Baseline features | Gaps we can exploit |
|---|---|---|---|
| Tanishq | Premium | Live gold rate, hallmark, Golden Harvest scheme, store booking, video call | Slow site, no price breakdown on many PDPs |
| CaratLane | Mid-premium | Breakdown, try-at-home, 3D/AR try-on, 15-day returns, Lifetime exchange | Heavy pages; scheme is basic |
| BlueStone | Mid | Video call, breakdown, schemes, EMI | Cluttered UI |
| Kalyan / Malabar online | Premium | Gold rate, schemes, store pickup | Weak mobile UX |
| Melorra | Mid (trend) | Fixed pricing, weekly drops | No live rate |

**Table stakes** (all must be present at GA):
- Price breakdown.
- Hallmark/HUID display.
- Certified diamonds.
- Lifetime exchange policy.
- EMI.
- Free insured shipping.
- 15–30-day returns.
- Video consultation CTA.
- Ring size guide.

**Gaps against these:**
- The SOW lacks a "try at home" programme, which is acceptable (not in scope).
- The SOW lacks a store locator; it is out of scope because the client sells online-first.
- **Video call is covered by Bespoke consultation booking.** Consider reusing the same slot booking for general "Talk to an expert" (flag).

**Differentiators:**
- Rate-change safety lock.
- Price alerts with rate chart.
- Guest checkout until payment.
- Photo try-on without upload.
- Transparent scheme passbook in grams.

**Common user complaints:** delayed refunds, size exchange friction, unclear making charges, hidden scheme T&Cs. The SOW already covers all four.

## 0F. Third-Party Integration Research

| Integration | Provider | Sandbox? | Onboarding time | Key risk | Action before dev |
|---|---|---|---|---|---|
| Payments | Razorpay | Yes (test keys in use) | 1–2 weeks live KYC | Jewellery is a high-risk MCC, so expect extra documents (GSTIN, BIS) | Client starts live activation in week 1 |
| Recurring | Razorpay Subscriptions / UPI AutoPay | Yes | Needs separate enablement on the account | ₹15,000 per-debit limit without PIN; not all banks support AFA | Confirm the feature is enabled for the MCC; cap or warn above ₹15k |
| Shipping | Shiprocket | Partial (no true sandbox; use a test pickup) | 1–3 days | Couriers' declared-value caps for gold not published; insurance limits per package | Get written courier list + max declared value for jewellery from Shiprocket |
| Metal rates | gold-api.com + exchangerate-api | Free, no key | Immediate | Spot ≠ Indian retail (IBJA/MCX); outages | Keep manual fallback + approval lock (exists) |
| Email | Amazon SES / SendGrid | SES sandbox mode | SES production access 1–2 days | Domain SPF/DKIM/DMARC needed | Client provides DNS access |
| SMS/WhatsApp | MSG91 | Yes (test credits) | DLT 7–10 business days; WhatsApp templates need Meta review | No SMS until DLT is approved | Decide registering entity (PRD OQ-5) |
| KYC | IDfy or Zoop | Yes | Contract + 2–5 days | Per-call cost; PAN-name match rules | Pick one vendor; budget per call |
| Media | Cloudinary | Yes | Immediate | Free tier bandwidth | Plan tier by catalogue size |
| Documents | AWS S3 | n/a | Immediate | Private bucket, signed URLs | Client AWS account |
| Chat | Tawk.to | Yes | Immediate | Webhook secret | Exists |
| Analytics | GA4, GTM, Meta Pixel | Yes | Immediate | Consent gating | Consent mode setup |

## 0G. Security Research

| Threat | Likelihood | Impact | Mitigation | Phase |
|---|---|---|---|---|
| Card testing via checkout | Med | Chargebacks, Razorpay risk flag | Order-create rate limit per IP/user, Razorpay risk engine, CAPTCHA after 3 failed payments | M3 |
| Price tampering | High (tried often) | Revenue loss | Server-only pricing (exists, CO) | M1 |
| Coupon brute force | Med | Revenue loss | ≥ 8-char codes, sign-in required, rate limit (exists) | M3 |
| Gift card guessing | Med | Direct loss | 16-char random codes, rate limit, lock after 5 misses | M5 |
| Account takeover (stuffing) | High | Orders to attacker address | Lockout + per-IP limit (exists); new-address email alert | M1 |
| IDOR on orders/invoices/passbook/bespoke files | Med | PII leak | Ownership check in every repository query; tests per entity | M1–M5 |
| Malicious upload (bespoke PDFs, review photos) | Med | Stored XSS / malware | MIME sniff + extension allow-list, size caps, private S3 for PDFs, `Content-Disposition: attachment` | M5 |
| COD fraud / fake orders | High (India) | Return-to-origin cost | COD limit, OTP confirmation on COD (MSG91), block repeat RTO numbers | M6 |
| Scheme fraud (stolen PAN) | Low | Legal | PAN-name match via IDfy, mandate in the holder's name | M5 |
| Rate feed poisoning | Low | Mispricing | Approval lock (exists) | M1 |
| Admin privilege escalation | Low | Total compromise | Permission check per route in middleware + tests per role | M1 |
| PII in logs | Med | DPDP breach | Structured logger with redaction (email, phone, PAN) | M1 |

## 0H. SEO & Content Architecture Research

**URL scheme** (decide now; it is a one-way door):

| Page | URL |
|---|---|
| Product | `/products/{slug}` |
| Set | `/sets/{slug}` |
| Category | `/category/{slug}` |
| Collection | `/collections/{slug}` |
| Info pages | `/info/{slug}` |
| Gold scheme | `/gold-scheme` |
| Bespoke | `/bespoke` |

- Keep the current slugs so that existing links survive.
- Filters use query parameters with `canonical` pointing to the clean category URL, and filtered pages are `noindex,follow` (except the curated "metal" and "occasion" landing pages, which get their own static paths if marketing wants them).
- The current client-rendered SPA ships meta via `useSeo`. Google renders JS, but social previews (WhatsApp/Facebook) do not. **Pre-render** product and set pages, or add a server-side meta injection at the edge, to get correct OG previews (flag).

**Structured data**

| Page | Schema.org types |
|---|---|
| PDP | `Product` + `Offer` (INR, availability) + `AggregateRating` |
| Category / product | `BreadcrumbList` |
| Home | `Organization` + `WebSite` (+ SearchAction) |
| Size guide and scheme pages | `FAQPage` |

**Titles**
- Title format: `{Product name} in {Purity} {Metal} | LuxeJewels`, ≤ 60 characters.
- Description: 140–160 characters with weight and price cue.

**Keywords**
- Use Indian search terms in category names and slugs, such as "gold earrings for women", "mangalsutra", "bridal jewellery set", "22k gold chain".
- Category slugs should follow search terms, not internal names.

## 0I. Infrastructure & Performance Research

- **Targets:** LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 on mobile 4G (PRD NFR-01).
- **Heaviest risks:**
  - Product images: serve them via Cloudinary `f_auto,q_auto,w_*` with `srcset`.
  - Recharts bundle on admin only.
  - Price quote API round-trips.
- **Caching:**
  - Listings and "From" prices are cached server-side, invalidated on rate approval (exists).
  - Static assets are immutable with hashed filenames on a CDN.
  - The API is never cached by the service worker (exists).
- **Remote DB latency** (observed in dev):
  - Co-locate the API and Postgres in the same region (Mumbai, `ap-south-1`).
  - Use connection pooling (PgBouncer or Prisma Accelerate).
- **Environments:** local, staging and production, with separate databases and Razorpay test vs live keys.
- **Backups:**
  - Managed Postgres daily snapshot with 30-day retention and point-in-time recovery if the plan allows.
  - Restore drill once per release.
- **Rough monthly cost at launch:**

| Item | Cost |
|---|---|
| Vercel Pro | ~$20 |
| Render/AWS API | ~$25–50 |
| Managed Postgres | ~$25–60 |
| Cloudinary | free to $89 |
| SES | ~$1 |
| MSG91 | pay per SMS |
| IDfy | pay per check |
| **Total** | **≈ ₹10k–20k/month** before SMS/KYC usage |

## 0J. Asset & Content Inventory

| Asset type | Required for | Quantity | Who provides | Lead time | Status |
|---|---|---|---|---|---|
| Product photography (white bg + model shots, ≥ 2000 px) | PDP, PLP, try-on overlays | All live SKUs, ≥ 4 per product | Client / photographer | 3–6 weeks | Demo images only |
| Product data sheet (weights, stones, HUID, sizes) | Product editor import | All SKUs | Client | 2–3 weeks | Not started |
| Logo (SVG) + brand guide | Header, emails, invoice | 1 | Client | 1 week | Placeholder logo |
| Banner/hero creatives | Home, collections | 6–10 | Client / designer | 2 weeks | Demo |
| Legal pages (privacy, terms, returns, shipping, grievance officer) | Footer, compliance | 6 | Client legal | 2–3 weeks | Draft placeholders |
| Gold scheme T&C | Scheme enrolment | 1 | Client CA/legal | 3–4 weeks | Not started |
| Email/SMS template copy | Notifications | ~15 | Wire Wings drafts, client approves | 1 week | Email drafts exist |
| DLT templates | SMS | ~8 | Client registers | 7–10 business days | Not started |
| Diamond certificates (PDF) | PDP download | Per certified piece | Client | Ongoing | Not started |
| Sample CAD renders | Bespoke quote screen | 3–5 | Client designer | 1 week | Not started |
| Accounts: Razorpay live, Shiprocket, AWS, SES domain, MSG91, IDfy, GA4/GTM/Meta, domain + DNS | Integrations | — | Client | 1–14 days each | Not started |

---

# STEP 1 — Three-Pass Analysis (summary)

- **Pass 1:** see the product profile at the top of Step 0.
- **Pass 2 (hidden scope found):**
  - Deliverables include an **OpenAPI doc**, **admin user manual**, **environment guide**, **security report** and **accessibility report**. These are planned in M7.
  - The Integrations section adds COD OTP via MSG91 and pincode serviceability; these are planned in M6.
- **Pass 3 (admin counterparts):** every user feature is mapped. Missing in the SOW and flagged in Step 5:
  - Consultation slot calendar management.
  - Email/SMS template editing.
  - Feature-flag admin.
  - Returns queue.
  - Staff management screen.

---

# STEP 2 — Figma Screen List

States legend: **D** default · **L** loading/skeleton · **E** empty · **Er** error · **S** success.

## User-facing screens

| ID | Screen / page | Screens & states | Key fields & UI elements |
|---|---|---|---|
| F-U01 | Global header + mega menu | D, sticky-scrolled, mobile drawer | Logo, search, categories mega menu, wishlist, account, bag count, theme toggle, live gold-rate chip (22K/10 g) |
| F-U02 | Footer | D | Policies, grievance officer link, newsletter email field, social, payment icons, BIS/certification badges |
| F-U03 | Home | D, L | Hero carousel, category tiles, collections, bestsellers, sets row, trust row, recently viewed (C: has history), scheme + bespoke promos (C: feature flags on) |
| F-U04 | Search overlay | D, typing suggestions, E (no results), L | Input (min 2 chars), product/category suggestions, recent searches |
| F-U05 | Product listing (category/collection/search) | D, L skeleton, E (no match + clear filters), filter drawer (mobile) | Filters: category, metal, purity, colour, stone, occasion, ready-to-ship, price range slider; sort; result count; chips with clear |
| F-U06 | Product card + Quick Add modal | D, hover, Quick Add (options), added toast, out-of-stock | Metal/purity, colour, size (C: type has size), qty stepper, live price, Add to bag |
| F-U07 | Product detail page | D, L price shimmer, out-of-stock, Er (quote fail) | Gallery + zoom, metal/purity/colour/size/stone selectors (size C: hasSize; stone C: hasStones), live price, breakdown panel, trust row, HUID + certificate download (C: diamond cert), Buy now, Add to bag, wishlist, price alert, rate chart, complete the look, part of sets, reviews |
| F-U08 | Price breakdown panel | Collapsed, expanded | Metal (rate × weight), wastage, making, stones lines, setting, other, GST split, total |
| F-U09 | Ring sizer modal | Calibrate (card), slider measure, strip mm input, result | Card-fit slider, diameter slider, circumference mm field (40–75), result US/IN size, "Choose size" |
| F-U10 | Photo try-on modal | Upload, place/resize/rotate, save, Er (bad file) | File input (image only), overlay controls, metal colour, Save PNG; "photo never leaves your device" note |
| F-U11 | Rate chart + price alert modal | Chart D/E, alert form, S, Er (target out of range) | 30-day chart; email (C: guest), target price (50–99% of current) |
| F-U12 | Set detail page | D, L, component configuring | Components list each with metal/size/stone selectors, combined price, breakdown per component |
| F-U13 | Reviews section + write review modal | List D/E, "With photos" filter, form, S, Er | Stars 1–5, title, comment (10–2,000), photos ≤ 3 (≤ 5 MB), verified badge |
| F-U14 | Mini bag drawer | D, E | Lines, free-shipping progress, subtotal, checkout CTA |
| F-U15 | Bag page | D, E, Er (item now unavailable / price changed) | Line breakdown, qty stepper, move to wishlist, remove, coupon (C: signed in), gift card (C: signed in), totals |
| F-U16 | Checkout — delivery | Guest, signed-in with saved addresses, Er validation | Name, mobile (10 digits), line1, line2, city, state, PIN (6), save address, delivery estimate, PIN serviceability check |
| F-U17 | Checkout — gift options | Off, on | Gift toggle, wrap toggle, message (≤ 250 counter), hide prices |
| F-U18 | Checkout — PAN step | C: total > ₹2,00,000 | PAN field (`[A-Z]{5}[0-9]{4}[A-Z]`), name, verify state (L/S/Er), Form 60 link |
| F-U19 | Checkout — payment | D, Razorpay sheet, COD (C: ≤ limit and enabled), COD OTP, scheme balance (C: matured plan), gift card, L, Er (payment failed, retry) | Method radios, order summary, pay CTA |
| F-U20 | Sign-in gate at payment | D, Er | Email prefilled, password, register link, forgot link; "your bag and details are kept" |
| F-U21 | Order success | S | Order no., ETA, invoice link, gift slip link (C: gift), continue shopping |
| F-U22 | Sign in / Register / Forgot password | D, Er, lockout, code entry, S | Email, password rules, 6-digit code, new password, consent checkboxes (terms + marketing opt-in) |
| F-U23 | My Account dashboard + nav | D | Orders, addresses, wishlist, price alerts, bespoke, gold plan, profile, privacy |
| F-U24 | My Orders list + order detail | D, E, cancel confirm dialog, refund pending | Timeline, courier/AWB, items, invoice, gift slip, cancel (C: before dispatch), return/exchange (C: delivered and within window) |
| F-U25 | Return/exchange request | Form, S, Er | Items, reason enum, photos, type (return/exchange), refund mode (C: return) |
| F-U26 | Invoice + gift slip (print) | Print layout | GSTIN, HSN 7113, tax split, amount in words; gift slip without prices |
| F-U27 | Addresses, profile, change email/password | D, Er, S | Same address fields; current password required for email/password change |
| F-U28 | Wishlist + price alerts list | D, E | Items with live price; alerts with status and remove |
| F-U29 | Privacy & data (DPDP) | D, export requested, delete confirm | Download my data, delete account (type DELETE to confirm), marketing consent toggle |
| F-U30 | Bespoke landing | D | How it works, gallery, CTA |
| F-U31 | Bespoke request form | Step 1 details, step 2 files, step 3 review, S, Er (file too large/type) | Type, metal/purity, stone pref, budget min/max, size (C: ring/bangle), required-by (≥ +21 days), notes, files ≤ 5 |
| F-U32 | Consultation booking | Calendar, slot picked, S, E (no slots) | Mode video/store, date, slot, phone |
| F-U33 | My Bespoke request detail | Stages timeline, quote view, approve + pay advance, messages | Quote lines (engine), renders, valid-until, advance %, message thread |
| F-U34 | Gold scheme landing + plan calculator | D | Plans, instalment slider (≥ ₹1,000), maturity value, bonus, T&C link, FAQ |
| F-U35 | Scheme enrolment | Step PAN verify, step terms, step mandate (Razorpay), S, Er (PAN mismatch, mandate failed) | PAN, name as per PAN, DOB, instalment, terms checkbox (version logged), AFA note (C: instalment > ₹15,000) |
| F-U36 | Gold plan passbook | D, E, matured, closed | Ledger table (date, amount, rate, grams, channel), totals, next due, download statement, early-close request |
| F-U37 | Gift card balance check + buy page | D, Er | Code, balance; buy amount, recipient email, message (C: buy flow in scope) |
| F-U38 | Info pages (size guide, care, shipping, returns, privacy, terms, grievance) | D | Rich text, FAQ accordion |
| F-U39 | 404, offline page, cookie/consent banner | D | Consent categories: necessary, analytics, marketing |

## Admin-facing screens

| ID | Screen / page | Screens & states | Key fields & UI elements |
|---|---|---|---|
| F-A01 | Admin sign-in + shell | D, Er, role-limited nav | Sidebar filtered by role, breadcrumb, user menu |
| F-A02 | Dashboard | D, L, E (new store) | KPI cards vs previous period; pipelines (to fulfil, low stock, idle bags, pending rates, open bespoke, scheme due); charts |
| F-A03 | Metal rate manager | D, fetch in progress, pending approval, history | Base rate per metal, fetch time, duty %, premium %, alert %, source api/manual, Fetch now, Approve/Reject, history table |
| F-A04 | Purity & colour master | List, edit drawer | Fineness, purity %, density, use (jewellery/coins), colours, plating |
| F-A05 | Stone rate manager | Grid editor, Excel upload preview, Er rows | Kind, shape, size range, clarity + colour (C: diamond), grade (C: gemstone), unit, slabs |
| F-A06 | Making charge matrix | List, rule editor | Scope, scope target (C: not default), mode, value, min margin |
| F-A07 | Size charts & weight factors | Ring/bangle/chain tabs | Size, diameter/length, weight factor |
| F-A08 | Jewellery types & catalogue lists | List, edit | Type name, hasSize, hasStones, default making rule; collections, occasions, sections |
| F-A09 | Price simulation | D, result | Build a piece with unsaved edits; breakdown compare before/after |
| F-A10 | Product list | D, L, E, bulk actions | Search, filters (status, category, stock), archive confirm |
| F-A11 | Product editor (stepper) | Basics, metal & weight, sizes (C), stones (C), images, SEO, flags/HUID, preview price, Er | All product fields from 0B |
| F-A12 | Set builder | Components picker, overrides, preview price | Components ≥ 2, qty, overrides, making discount % |
| F-A13 | Inventory | D, low/out filters, CSV import preview with line errors, S | SKU, stock, low-stock level, export CSV/XLSX, import |
| F-A14 | Coupons | List, editor | Code, type %/flat, value, min order, usage limit, per-user limit, valid from/to |
| F-A15 | Gift cards | List, issue, ledger | Code (masked), value, balance, expiry, issued to, redemptions |
| F-A16 | Orders pipeline | Tabs (to fulfil, shipped, delivered, cancelled, refund pending, returns), gift tag | Search by no./phone, date filter |
| F-A17 | Order detail | D, status step guard (tracking required), refund approve confirm, mark COD paid, Shiprocket AWB create | Timeline, items + snapshot, customer, address, invoice/gift slip print, PAN (C: > ₹2L, masked) |
| F-A18 | Returns queue | List, detail approve/reject | Reason, photos, type, refund or credit amount |
| F-A19 | Abandoned bags | List, send reminder confirm | Customer, value, idle since, last reminded, opt-out flag |
| F-A20 | Bespoke Kanban board | Columns by stage, card detail drawer | Request fields, files, quote builder (engine lines), advance status, messages |
| F-A21 | Consultation calendar | Week view, add slots, booked slot detail | Mode, capacity, meeting link (C: video), store (C: in-store) |
| F-A22 | Scheme plans setup | List, editor | Months (10/11), min instalment, bonus type/value, early-closure rules, T&C version |
| F-A23 | Scheme enrolments + due queue | List (KYC status filter), due/overdue tab, enrolment detail with ledger | Record in-store payment form (amount, mode, receipt no.), redeem, close |
| F-A24 | Customers + customer detail | List, detail, deactivate confirm | Orders, wishlist/alert counts, scheme, bespoke |
| F-A25 | Reviews moderation | List with photos, delete confirm | Rating, text, photos, verified |
| F-A26 | CMS: banners, pages, collections content | List, editor | Image, link, schedule; page rich text + SEO |
| F-A27 | Reports | Sales (range presets/custom), abandoned value, price-alert conversion, scheme report | Export Excel/CSV/PDF |
| F-A28 | Email log + templates | Log list, template editor preview | Status, masked secrets; template subject/body variables |
| F-A29 | Settings | Store/GSTIN, shipping, payments (COD limit < ₹2L), integrations status, feature flags | Validation on each field |
| F-A30 | Staff & roles | Staff list, invite, role assignment | Name, email, role, active |
| F-A31 | Activity log | List, filters | Who, what, entity, when, diff |

---

# STEP 3 — Development Milestones

Milestones follow the SOW timeline phases.
- SOW Phase 1 (Discovery & Design) delivers the Figma list above, plus **M0**, a short engineering setup run in parallel.
- Third-party integrations sit in their own milestone (**M6**) so that the core build is never blocked. M6 runs in parallel with M3–M5.

| Milestone | SOW phase |
|---|---|
| M0 Foundation | Phase 1 (parallel to design) |
| M1 Core Platform | Phase 2 |
| M2 Storefront | Phase 3 |
| M3 Checkout & Orders | Phase 4 |
| M4 Growth & Confidence Tools | Phase 5 |
| M5 Bespoke Studio & Gold Scheme | Phase 6 |
| M6 Integrations | Phases 4–6 (parallel) |
| M7 QA, Security & Launch | Phase 7 |

## M0 — Foundation (monorepo + TypeScript)

> **Status (2026-12-16):**
>
> **Done:**
> - D-0.01 to D-0.08, D-0.10 to D-0.13, D-0.15, D-0.18, D-0.19 and D-0.20.
> - D-0.14: decided to keep Node's built-in test runner instead of adding Vitest.
>
> **Moved:**
> - D-0.09 (typed API client) and D-0.21 (design tokens) move to M2, with the web TypeScript work.
> - D-0.17 (seed scripts in TS) moves to M1, alongside the repositories.
>
> **Blocked:** D-0.16 (staging) needs the client's hosting accounts.

| ID | Task | Scope & field detail |
|---|---|---|
| D-0.01 | Monorepo scaffold | npm workspaces: `apps/web`, `apps/api`, `packages/shared`; root scripts `dev`, `build`, `test`, `lint`, `typecheck` (FR-P01) |
| D-0.02 | TypeScript config | `tsconfig.base.json` strict, `noUncheckedIndexedAccess`; per-app extends; path alias `@shared/*` (FR-P02) |
| D-0.03 | ESLint + Prettier | typescript-eslint, react-hooks, import order; rule: no `@prisma/client` import outside `repositories/` (FR-P03, FR-P07) |
| D-0.04 | Move client into `apps/web` | Keep Vite 7 + Tailwind 4; rename `.jsx` to `.tsx` incrementally with `allowJs` until done |
| D-0.05 | Move server into `apps/api` | Keep Express; `src/{routes,controllers,services,repositories,middleware,jobs,lib}`; `tsx` for dev, `tsc` build |
| D-0.06 | Env validation | Zod schema for every variable (DATABASE_URL, JWT_SECRET ≥ 48 chars in prod, PAYMENT_KEY/SECRET, CLOUDINARY_*, SMTP_*, RATE_LIMIT_MAX…); fail fast at boot (FR-P06) |
| D-0.07 | Prisma migration baseline | `prisma migrate diff` from current DB to `0001_baseline`; switch scripts from `db push` to `migrate deploy` (FR-P08) |
| D-0.08 | Shared Zod schemas package | Address, Product, Order, Auth payloads; export inferred types to web and api (FR-P04) |
| D-0.09 | Typed API client | `apps/web/src/lib/api.ts` on axios with CSRF header, refresh-retry and typed responses from shared schemas (CO from `api.js`) |
| D-0.10 | Structured logger | pino with redaction paths: `email`, `phone`, `pan`, `password`, `authorization`, `cookie` (0G) |
| D-0.11 | Error model | `AppError(code, status, message)`; central handler; no stack unless `DEBUG_ERRORS` and not prod (CO) |
| D-0.12 | Feature flag service | `FeatureFlag(key, enabled, env)` table + cached reader; flags: `bespoke`, `goldScheme`, `giftCards`, `returns` (FR-P10) |
| D-0.13 | Move QA suites | `qa/` to `tests/api` workspace; keep 16 suites green against the TS API |
| D-0.14 | Unit test runner | Vitest for web and api; coverage reporter; pricing threshold 90% (NFR-20) |
| D-0.15 | CI update | Jobs: typecheck, lint, unit, API suites on Postgres 16 with `migrate deploy`, `npm audit --audit-level=high`, web build (NFR-18) |
| D-0.16 | Staging environment | Vercel (web) + Render/AWS ap-south-1 (api) + managed Postgres; separate secrets; deploy on merge to `main` |
| D-0.17 | Seed scripts in TS | `seed`, `seedCatalog --reset`, `seedDemoUsers` ported; guard: refuse `--reset` when `NODE_ENV=production` |
| D-0.18 | OpenAPI generation | zod-to-openapi from shared schemas; serve `/api/docs` (FR-P09) |
| D-0.19 | Health and readiness | `/health` (process), `/ready` (DB ping + pricing cache warm) |
| D-0.20 | Developer docs | `README`, `docs/ARCHITECTURE.md` (layers, folder rules), `CONTRIBUTING.md` (branch, PR, test rules) |
| D-0.21 | Design tokens to code | Tailwind theme from Figma tokens: colour, type scale, spacing, radius; dark theme variables |

## M1 — Core Platform

| ID | Task | Scope & field detail |
|---|---|---|
| D-1.01 | Auth repository + service (TS) | User, RefreshSession; bcrypt cost 10+; lockout after 5 fails for 15 min (CO, FR-U04) |
| D-1.02 | Cookie sessions | `lj_at` 15 min path `/api`, `lj_rt` 7 d path `/api/auth`, rotation, reuse → revoke all (CO, FR-U01/U02) |
| D-1.03 | Revocation by `iatMs` | `issuedBefore(passwordChangedAt)` ms check on every request (CO, FR-U03) |
| D-1.04 | CSRF header guard | Non-GET with cookie auth requires `X-CSRF: 1` (CO, FR-U07) |
| D-1.05 | Rate limiters | general (`RATE_LIMIT_MAX`), auth per IP (10 prod), forgot-password; 429 JSON body (CO) |
| D-1.06 | Forgot password | 6-digit code, 10 min, 5 attempts, neutral response, `PasswordReset` table (CO, FR-U05) |
| D-1.07 | RBAC model | `Role(name)`, `Permission(module, action)`, `StaffRole`; seed 6 roles per SOW §5 |
| D-1.08 | Permission middleware | `requirePermission('orders','write')` on every admin route; 403 body; test matrix per role (FR-A15) |
| D-1.09 | Activity log | Middleware writes who/what/entity/id/diff on admin writes (CO, FR-A14) |
| D-1.10 | Pricing engine as pure module | `packages/shared/pricing`: `quote(input, master) → breakdown`; no I/O (FR-P05) |
| D-1.11 | Purity rate formula | `base ÷ basePurity% × purity% × (1+premium) × (1+purityAdj)` with unit tests per metal (FR-PR03) |
| D-1.12 | Making rule resolver | Product → purity → type → default; per-gram / % / flat; min-margin guard (FR-PR04/05) |
| D-1.13 | Stone pricing | 4Cs grid lookup, gemstone grade, per-ct/per-piece, quantity slabs; missing grid cell returns a typed error |
| D-1.14 | Size-weight scaling | `netWeight × factor(size)` from size chart (FR-PR07) |
| D-1.15 | GST split | Intra-state CGST 1.5 + SGST 1.5, inter-state IGST 3 by `placeOfSupply` vs store state (FR-PR02) |
| D-1.16 | Pricing master store | Versioned JSON, 30 s cache with version check (CO) |
| D-1.17 | Rate propose/apply | `proposeRate` holds moves > alert %; `applyRate` writes `RateLog`; reprice job + alert recheck ≤ 5 min (CO, FR-PR10–12) |
| D-1.18 | Rate feed job | Daily at `rates.fetchAt`; gold-api × USD/INR + duty; manual fallback; `lastFetch` status (CO, FR-PR09) |
| D-1.19 | Master Panel API | CRUD for purities, colours, stones, making rules, size charts, types; Zod-validated; activity logged |
| D-1.20 | Price simulation endpoint | `POST /pricing/simulate` with unsaved master diff → before/after breakdown (FR-A02) |
| D-1.21 | Catalogue repositories | Category, Collection, JewelleryType(hasSize, hasStones), Product, ProductStone, Variant, Set, SetComponent |
| D-1.22 | Product admin API | CRUD + archive; conditional validation (sizes required iff type.hasSize; stones iff hasStones; HUID required iff gold) |
| D-1.23 | Set admin API | Components ≥ 2, overrides, making discount %; price via engine (FR-S01) |
| D-1.24 | Image upload service | Cloudinary signed upload, folder per entity, alt text required; delete on archive purge |
| D-1.25 | Admin UI: Master Panel screens | F-A03–F-A09 in TS (CO, restyled) |
| D-1.26 | Admin UI: product editor + set builder | F-A10–F-A12 with conditional steps |
| D-1.27 | Money and weight types | `Decimal` in Prisma, paise integer in API responses; helper `formatINR` with Indian grouping |

## M2 — Storefront

| ID | Task | Scope & field detail |
|---|---|---|
| D-2.01 | App shell + routing (TS) | Layouts, `lazyWithReload`, error boundary, 404 (CO) |
| D-2.02 | Header, mega menu, live rate chip | 22K/10 g from cached master; mobile drawer (F-U01) |
| D-2.03 | Footer + legal links | Grievance officer, policies (F-U02, E-Commerce Rules 2020) |
| D-2.04 | Home page | Banners from CMS, tiles, bestsellers, sets, recently viewed (F-U03) |
| D-2.05 | Listing API | Filters: category[], metal[], purity[], colour[], stone[], occasion[], readyToShip, priceMin/Max; sort 5 options; cursor pagination 24 (FR-C02/C03) |
| D-2.06 | "From" price cache | Lowest-config price per product cached; invalidated on rate apply (CO, FR-C01) |
| D-2.07 | Listing UI + filter drawer | URL query state, chips, skeleton, empty state (F-U05) |
| D-2.08 | Search API | Postgres full-text (`tsvector` on name, category, tags) + trigram; suggestions p95 ≤ 300 ms (FR-C04) |
| D-2.09 | Search overlay UI | Debounce 200 ms, min 2 chars, recent searches local (F-U04) |
| D-2.10 | Product card + Quick Add | Conditional size select; add to bag; toast (CO, F-U06, FR-K01) |
| D-2.11 | PDP data API | Product, options, stones, HUID, certificate URL, related, sets containing it |
| D-2.12 | Quote API | `POST /pricing/quote` options → breakdown; p95 ≤ 300 ms (FR-D01) |
| D-2.13 | PDP UI | Selectors, live price shimmer, breakdown, trust row, HUID, sticky mobile CTA (F-U07/U08) |
| D-2.14 | Complete the look + part of sets | ≤ 4 cross-category items (CO, FR-C06) |
| D-2.15 | Recently viewed | 12 items local, products + sets (CO, FR-C07) |
| D-2.16 | Set detail page | Per-component config, combined price (CO, F-U12, FR-S01/S02) |
| D-2.17 | Collections index + hide empty | Hide collections with no live items (CO, FR-C05) |
| D-2.18 | Wishlist | Products + sets, sync on login, guest local merge (CO) |
| D-2.19 | Reviews API | One per user/product, 10–2,000 chars, ≤ 3 photos via review upload only, verified flag (CO, FR-R01–R03) |
| D-2.20 | Reviews UI | Breakdown bars, "With photos" filter, write modal (F-U13, FR-R04) |
| D-2.21 | SEO hook + JSON-LD | `useSeo`; Product/Offer/AggregateRating, BreadcrumbList, Organization/WebSite (CO, FR-E01/E02) |
| D-2.22 | Sitemap + robots | `/sitemap.xml` live items; robots disallows `/account`, `/checkout`, `/admin` (CO, FR-E03) |
| D-2.23 | Social preview meta | Pre-render or edge meta injection for `/products/*` and `/sets/*` (0H flag) |
| D-2.24 | PWA | Manifest, icons, SW never caches `/api`, offline page, install button (CO, FR-E04) |
| D-2.25 | Info pages + size guide | CMS-driven rich text, FAQ JSON-LD (F-U38) |
| D-2.26 | Consent banner | Necessary / analytics / marketing; stores choice; gates GTM tags (0D) |
| D-2.27 | Image delivery | Cloudinary `f_auto,q_auto`, `srcset` 320–1600, lazy below the fold, width/height set (NFR-01) |

## M3 — Checkout & Orders

| ID | Task | Scope & field detail |
|---|---|---|
| D-3.01 | Cart repository | Cart(userId or guestToken), CartItem(productId or setId, options jsonb, qty 1–10) |
| D-3.02 | Bag API | Add/update/remove; every response re-priced by engine; merge guest cart on login (CO) |
| D-3.03 | Mini bag + bag page | Breakdown, free-shipping progress, move to wishlist (CO, F-U14/U15, FR-K09) |
| D-3.04 | Coupon engine | %/flat, min order, usage limit, per-user limit, dates; applies to making only; reason codes (CO, FR-K07, FR-PR06) |
| D-3.05 | Address book API | Fields + regex from 0B; default flag; max 10 per user (CO, FR-K04) |
| D-3.06 | Guest checkout flow | Session-stored guest details; sign-in gate at payment; save address once after login (CO, FR-K02/K03) |
| D-3.07 | Checkout UI delivery step | F-U16; refresh-safe (CO, FR-K10) |
| D-3.08 | Gift options | isGift, wrap, message ≤ 250, hide prices (CO, FR-K08, F-U17) |
| D-3.09 | PAN capture for high-value | Show when total > ₹2,00,000; regex; stored encrypted; Form 60 option (0D, F-U18) |
| D-3.10 | Order create transaction | Re-price, reserve stock (`StockMove`), count coupon use, snapshot, idempotency key = Razorpay order id (CO, FR-K06, FR-O02, NFR-06) |
| D-3.11 | Razorpay order + verify | Create order server-side; verify HMAC signature; mark paid; webhook `payment.captured` as backup |
| D-3.12 | COD | Enabled flag, limit < ₹2,00,000 (validation), COD OTP hook (M6) (CO, FR-K05) |
| D-3.13 | Payment UI + failure retry | F-U19; retry without creating a second order |
| D-3.14 | Card-testing guard | Order-create limit 5/10 min per user, 20/h per IP; CAPTCHA after 3 failed payments (0G) |
| D-3.15 | Order status machine | Allowed transitions table; `shipped` requires courier + AWB (CO, FR-O01) |
| D-3.16 | Cancel + refund pending | Customer cancel before dispatch; restore stock; paid → refund_pending (CO, FR-O03) |
| D-3.17 | Refund approval | Admin approves → Razorpay refund API → `Refund` row; webhook `refund.processed` updates status |
| D-3.18 | GST invoice | HSN 7113, tax split, amount in words, round-off, GSTIN; sequential invoice number per FY (CO, FR-O04) |
| D-3.19 | Gift slip | Price-free print view (CO, FR-O05) |
| D-3.20 | Ownership checks | Orders, invoices, slips return 404 for other users; tests (CO, FR-O06) |
| D-3.21 | My Orders UI | List + detail timeline, cancel confirm (F-U24) |
| D-3.22 | Admin orders pipeline + detail | Tabs, gift tag, guarded steps, mark COD paid, print (CO, F-A16/A17) |
| D-3.23 | Order emails | Placed, shipped, delivered, cancelled, refund (FR-E05) |
| D-3.24 | Low-stock trigger | Email when an order takes a SKU to `lowStockAt` (CO, FR-A16) |
| D-3.25 | Settings API + UI | Store, GSTIN regex, shipping fee/threshold, delivery days, payment toggles, COD limit (CO, FR-A13, F-A29) |
| D-3.26 | Customer admin | List, detail, deactivate/reactivate (CO, F-A24) |

## M4 — Growth & Confidence Tools

| ID | Task | Scope & field detail |
|---|---|---|
| D-4.01 | Ring size util (TS) | Diameter ↔ circumference ↔ US/IN size table; unit tests (CO) |
| D-4.02 | Ring sizer modal | Card calibration (85.6 mm), slider, strip mm 40–75, "Choose size" picks nearest offered (CO, FR-D03/D04) |
| D-4.03 | Photo try-on | Canvas overlay, move/resize/rotate, metal tint, save PNG, no upload (CO, FR-D05) |
| D-4.04 | Rate history API | Daily close per metal from `RateLog`, 30 days (CO, FR-D06) |
| D-4.05 | Rate chart UI | Line chart, empty state when < 2 points |
| D-4.06 | Price alert model + API | email, productId, options, target (50–99% of price), status, stop token (CO, FR-D07) |
| D-4.07 | Alert checker job | On rate apply/save: fire once, mark sent (CO) |
| D-4.08 | One-click stop link | Signed token, no login (CO, FR-D08) |
| D-4.09 | My price alerts UI | Status + remove (F-U28) |
| D-4.10 | Abandoned bag detector | Signed-in carts idle ≥ 1 h, live value (CO, FR-A10) |
| D-4.11 | Reminder job | After 24 h, ≤ 1 per 72 h, not twice for unchanged bag, respects `bagRemindersOff` (CO) |
| D-4.12 | Abandoned bags admin | List, manual send with confirm (F-A19) |
| D-4.13 | Mailer service | SMTP/SES adapter, `EmailLog`, secret redaction (CO, FR-A11) |
| D-4.14 | Email templates | Brand HTML layout + text fallback for 10 templates; preview route for admin |
| D-4.15 | Email log + template editor UI | F-A28; editable subject/body with variables, version saved |
| D-4.16 | Sales report query | Order-wise taxable, CGST/SGST/IGST, discount, shipping, total; method split; top pieces (CO, FR-A12) |
| D-4.17 | Date range parsing | Presets + custom ≤ 366 days, IST day bounds (CO) |
| D-4.18 | Export: XLSX/CSV/PDF | Dependency-free xlsx writer (CO); printable PDF view |
| D-4.19 | Abandoned value + alert conversion reports | Value idle by week; alerts sent → orders within 7 days |
| D-4.20 | Inventory list API + UI | Low/out filters, per-SKU alert level (CO, FR-A06, F-A13) |
| D-4.21 | Inventory export | CSV + XLSX (CO) |
| D-4.22 | Inventory import preview | Parse CSV, validate every line (SKU exists, stock int ≥ 0), show errors, apply only if zero errors, transaction (CO) |
| D-4.23 | Dashboard data | KPIs vs previous period, pipelines, 5 charts (CO, FR-A01) |
| D-4.24 | Review moderation | Delete review + Cloudinary photos (CO, FR-A09, F-A25) |
| D-4.25 | CMS banners and pages | CRUD, schedule start/end, image upload (F-A26) |

## M5 — Bespoke Studio & Gold Scheme (behind flags)

| ID | Task | Scope & field detail |
|---|---|---|
| D-5.01 | Bespoke models | BespokeRequest, BespokeFile, Quote, QuoteLine, BespokeMessage, stage enum (0B) |
| D-5.02 | Private file storage | S3 private bucket, signed PUT (≤ 10 MB, jpg/png/pdf, MIME sniff), signed GET 5 min, `Content-Disposition: attachment` for PDF |
| D-5.03 | Request API | Validation: requiredBy ≥ +21 days, size iff ring/bangle, files ≤ 5, budget min ≤ max (FR-B01) |
| D-5.04 | Request form UI | 3-step form F-U31 |
| D-5.05 | Consultation slots | Slot model, admin create recurring slots, booking with capacity lock (FR-B02, F-A21) |
| D-5.06 | Booking UI + confirmation | F-U32; email now, SMS via M6 |
| D-5.07 | Quote builder | Lines from pricing engine + custom labour line; validUntil; advance % (FR-B03) |
| D-5.08 | Quote approve + advance payment | Razorpay order for advance; stage → Approved on verify (FR-B04) |
| D-5.09 | Stage tracking + messages | Customer timeline, two-way messages, email on stage change (FR-B05, F-U33) |
| D-5.10 | Bespoke Kanban admin | Drag between stages with allowed transitions; permission `bespoke` (F-A20) |
| D-5.11 | Bespoke ownership tests | Files, quotes, messages IDOR tests |
| D-5.12 | Scheme plan model + admin | months ∈ {10, 11}, min instalment ≥ 1,000, bonus type/value, early closure rules, T&C version (F-A22) |
| D-5.13 | 365-day guard | Reject a plan whose `months` + grace would put redemption beyond day 364 (0D) |
| D-5.14 | Enrolment API | PAN verify (M6), terms version + timestamp, instalment ≥ plan min (FR-G01/G02) |
| D-5.15 | Mandate creation | Razorpay subscription/plan per enrolment; AFA note above ₹15,000 (FR-G03) |
| D-5.16 | Ledger model | SchemeLedger entries (instalment, bonus, redemption, reversal), grams = amount ÷ 22K rate, 4 dp (FR-G04) |
| D-5.17 | Mandate webhooks | `subscription.charged` → ledger entry; `payment.failed` → overdue + reminder; idempotent on payment id |
| D-5.18 | In-store payment recording | Staff form: amount, mode (cash < ₹2L / UPI / card), receipt no.; ledger with staffId (FR-G05) |
| D-5.19 | Passbook UI + statement | F-U36; PDF statement download |
| D-5.20 | Maturity + bonus | Job marks matured on maturityDate; adds bonus entry |
| D-5.21 | Redemption at checkout | Scheme balance as payment method; balance ≥ 0; partial redemption rules; ledger entry on order (FR-G06, FR-K12) |
| D-5.22 | Early closure | Request → staff approve; no bonus; redeem against jewellery only |
| D-5.23 | Due/overdue queue + reminders | Admin queue, reminder email/SMS (F-A23) |
| D-5.24 | Scheme reports | Collections, liability (open balance), redemptions; separate from sales (FR-G07) |
| D-5.25 | Gift cards | Ledger model, 16-char codes, issue, redeem at checkout, lock after 5 wrong codes (FR-K11, FR-A18) |
| D-5.26 | Returns portal | Request within window, admin approve/reject, refund via Razorpay or exchange credit (FR-O08, F-U25, F-A18) |
| D-5.27 | DPDP self-service | Data export JSON (async email), account deletion with anonymised orders kept for tax (FR-U09, F-U29) |

## M6 — Integrations

| ID | Task | Scope & field detail |
|---|---|---|
| D-6.01 | Integration adapter pattern | `apps/api/src/integrations/{provider}` with interface + fake for tests |
| D-6.02 | Razorpay webhooks | Signature verify, events: payment.captured, payment.failed, refund.processed, subscription.* ; idempotent store |
| D-6.03 | Razorpay live switch | Env-based keys; live smoke test checklist |
| D-6.04 | Shiprocket auth | Token cache (10-day expiry), retry on 401 |
| D-6.05 | PIN serviceability | Check at checkout; cache 24 h by PIN; COD availability flag |
| D-6.06 | Create shipment + AWB | On "Packed": create order, assign courier, AWB, label PDF; declared value = invoice value |
| D-6.07 | Pickup scheduling | Request pickup, store pickup date |
| D-6.08 | Tracking sync | Webhook or 2-hourly poll → order status + timeline (FR-O07) |
| D-6.09 | Shipping insurance | Flag + value per shipment; confirm max declared value (0F) |
| D-6.10 | SES production setup | Domain verify, SPF/DKIM/DMARC, bounce/complaint SNS → EmailLog status |
| D-6.11 | MSG91 SMS | DLT template ids per event; send service with log |
| D-6.12 | SMS events | Order placed/shipped/delivered, consultation booked, scheme due/failed (FR-E06) |
| D-6.13 | COD OTP | OTP 6 digits, 5 min, 3 attempts, MSG91 send/verify |
| D-6.14 | WhatsApp notifications (optional) | MSG91 WhatsApp templates after Meta approval |
| D-6.15 | PAN verification | IDfy/Zoop adapter: PAN + name → status, name-match score; store vendor ref, not raw response |
| D-6.16 | KYC encryption | PAN encrypted (AES-256-GCM, key from env/KMS), masked display `ABCDE****F` |
| D-6.17 | Metal rate provider switch | Adapter supports gold-api / IBJA / MCX feed via config |
| D-6.18 | Tawk.to | Signed webhook (fail closed), chat history (CO) |
| D-6.19 | GA4 + GTM | Data layer: view_item, add_to_cart, begin_checkout, purchase (with value INR) |
| D-6.20 | Meta Pixel + CAPI | Browser pixel via GTM, consent-gated; server Conversions API for purchase (optional) |
| D-6.21 | Error monitoring | Sentry web + api, release tags, PII scrubbing (NFR-19) |
| D-6.22 | Integrations status panel | Settings tab showing each provider: configured, last success, last error |

## M7 — QA, Security & Launch

| ID | Task | Scope & field detail |
|---|---|---|
| D-7.01 | API suite expansion | New suites: bespoke, scheme, gift cards, returns, DPDP, RBAC matrix |
| D-7.02 | Pricing coverage | ≥ 90% lines; golden-value tests for 20 reference pieces |
| D-7.03 | E2E browser tests | Playwright: 4 PRD journeys on mobile viewport (360×800) |
| D-7.04 | Load test | k6: 1,000 VUs browsing, 500 orders/day rate; p95 within NFR-02 + 20% |
| D-7.05 | Lighthouse CI | PDP, PLP, home mobile: LCP ≤ 2.5 s, CLS ≤ 0.1 |
| D-7.06 | Accessibility audit | axe in CI (0 serious), manual NVDA/VoiceOver pass on 4 journeys; report |
| D-7.07 | Security review | Auth, IDOR per entity, CSRF, CORS, rate limits, uploads, headers; report (SOW deliverable) |
| D-7.08 | Dependency audit | `npm audit` high = 0; licence check |
| D-7.09 | Security headers | Helmet CSP (Razorpay, Cloudinary, Tawk, GTM allow-list), HSTS, Referrer-Policy (NFR-07) |
| D-7.10 | Backup + restore drill | Snapshot schedule, restore to staging, record time |
| D-7.11 | Production environment | Domain, TLS, env secrets, Razorpay live, SES prod, Shiprocket live |
| D-7.12 | Data migration | Move demo/real catalogue, customers (if any) with scripts; verify counts |
| D-7.13 | Staging UAT | Client test script per module; sign-off sheet |
| D-7.14 | Go-live checklist | DNS, sitemap submit, GA4 live, webhooks pointed to prod, test order + refund |
| D-7.15 | Uptime monitoring | `/health` check 1 min, alert email/SMS (NFR-05) |
| D-7.16 | Rollback plan | Previous release redeploy, backward-compatible migrations rule |
| D-7.17 | Admin user manual | Per module, with screenshots (SOW deliverable) |
| D-7.18 | Environment guide | All env vars, provider setup steps (SOW deliverable) |
| D-7.19 | OpenAPI publish | Final `/api/docs`, versioned |
| D-7.20 | Handover | Repo access, credentials transfer, 30-day support window |
| D-7.21 | Post-launch metrics dashboard | GA4 funnels for PRD §3 metrics |

---

# STEP 4 — Summary

| Phase | Milestone | Focus | Task count |
|---|---|---|---|
| Research | Step 0 | Pre-project research (10 areas) | — |
| 1 | Figma | 39 user screens + 31 admin screens | 70 |
| 1 (parallel) | M0 | Monorepo, TypeScript, CI, staging | 21 |
| 2 | M1 | Auth, RBAC, pricing engine, Master Panel, catalogue admin | 27 |
| 3 | M2 | Storefront, search, PDP, sets, reviews, SEO, PWA | 27 |
| 4 | M3 | Bag, checkout, payments, orders, invoices, refunds | 26 |
| 5 | M4 | Confidence tools, alerts, reminders, emails, reports, inventory | 25 |
| 6 | M5 | Bespoke Studio, Gold Scheme, gift cards, returns, DPDP | 27 |
| 4–6 (parallel) | M6 | Razorpay, Shiprocket, SES, MSG91, KYC, analytics, monitoring | 22 |
| 7 | M7 | Testing, audits, launch, handover | 21 |
| **Total** | | | **196 dev tasks + 70 screens** |

About 45% of dev tasks are **carry-over (CO)**: these are ports with existing tests, which is the main reason a 16–17-week plan is realistic.

---

# STEP 5 — Flags: Gaps & Ambiguities

### Planning flags
| # | Flag | SOW ref | Needed |
|---|---|---|---|
| 1 | **Consultation calendar admin** not described (who sets slots, holidays, capacity) | §3D | Confirm F-A21 scope |
| 2 | **Staff management screen** implied by RBAC, not listed in Admin Panel | §5 | Confirm F-A30 |
| 3 | **Email/SMS template editing** — SOW says "templates in brand style" but not whether the admin edits them | §4J | Decide: editable or fixed |
| 4 | **Returns admin queue** not in §4E | §3G | Confirm F-A18 |
| 5 | **Lifetime exchange rules** (value % of metal, making deducted?) undefined | §3G | Client policy |
| 6 | **Gift card purchase by customers** — SOW only says admin issues cards | §4D | Decide: admin-only or sellable |
| 7 | **Scheme bonus and early-closure values** undefined | §3E, §12 | Client + CA (PRD OQ-4) |
| 8 | **Bespoke advance refund** on cancellation undefined | §3D | Client policy |
| 9 | **"Talk to an expert" video call** for regular products — competitors have it; SOW only for bespoke | §3D | Optional reuse of slots |
| 10 | Feature-flag admin screen not in SOW (PRD FR-P10 needs it) | PRD | Settings tab (F-A29) |

### Research-driven flags
| # | Flag | Source | Action |
|---|---|---|---|
| 11 | **365-day rule** for jewellers' schemes — plans must close and deliver within 364 days; no cash-out | 0D | Plan validation (D-5.13); legal sign-off |
| 12 | **PAN for orders > ₹2,00,000** not in SOW checkout | 0D | Added D-3.09 / F-U18 — confirm |
| 13 | **COD/cash ≥ ₹2,00,000 prohibited** (s.269ST) | 0D | Hard cap in settings + store payments |
| 14 | **UPI AutoPay ₹15,000 per debit** without PIN | 0F | UI note; consider e-NACH for larger plans |
| 15 | **Shiprocket jewellery acceptance + declared value caps** not published | 0F | Written confirmation before M6 |
| 16 | **DLT registration** blocks all SMS (7–10 business days) | 0F | Client starts in week 1 |
| 17 | **DPDP Rules** obligations commence around May 2027 — build now to avoid retrofit | 0D | D-5.27, consent banner |
| 18 | **E-Commerce Rules 2020** need grievance officer + seller details pages | 0D | Content from client |
| 19 | **SPA social previews** — WhatsApp/Facebook don't run JS | 0H | D-2.23 decision (pre-render vs Next.js, PRD OQ-2) |
| 20 | **e-invoicing (IRN)** required if client turnover > ₹5 Cr | 0D | Ask client's CA |
| 21 | **Silver HUID** status changed in 2025 — sources conflict | 0D | Verify with BIS |
| 22 | **KYC docs storage** — S3 private bucket needs client AWS account | 0I | Prerequisite list |
| 23 | **Product photography** is the longest lead item (3–6 weeks) | 0J | Brief photographer in week 1 |

---

### Research sources
- Gold scheme law: [LiveLaw](https://www.livelaw.in/amp/articles/law-relating-to-jewellery-brands-gold-savings-schemes-279580), [Retail Jeweller India](https://retailjewellerindia.com/gold-deposit-schemes-can-run-for-only-up-to-a-year), [GJC guidelines](https://www.gjc.org.in/pdf/guidelines_on_golod_savings_scheme.pdf)
- UPI AutoPay limits: [Cashfree docs](https://www.cashfree.com/docs/payments/subscription/upi-autopay), [Razorpay blog](https://razorpay.com/blog/upi-autopay-vs-card-e-mandates/), [Chargebee](https://www.chargebee.com/docs/payments/2.0/razorpay-rbi-e-mandate.html)
- Hallmarking/HUID: [BIS jewellers](https://www.bis.gov.in/hallmarking-jewellers/), [BIS FAQs](https://www.bis.gov.in/hallmarking-overview/hallmarking-faqs/mandatory/), [Business Today on silver HUID](https://www.businesstoday.in/personal-finance/investment/story/silver-jewellery-gets-safer-govt-makes-huid-compulsory-for-hallmarked-silver-boosting-transparency-consumer-trust-505408-2025-12-06)
- PAN / cash rules: [BankBazaar](https://www.bankbazaar.com/gold-rate/pan-card-mandatory-to-buy-gold-worth-rs-two-lakh-or-more.html), [IIFL](https://www.iifl.com/blogs/gold-loan/pan-card-requirement-for-gold-purchase-in-india-above-rs-2-lakh-cash-rule)
- DLT: [MSG91 DLT](https://msg91.com/help/dlt-process), [WebEngage TRAI DLT](https://docs.webengage.com/docs/trai-sms-dlt-regulations-india)
- Shipping: [Shiprocket jewellery guide](https://www.shiprocket.in/blog/how-to-ship-jewellery/), [Shiprocket insurance T&C](https://sr-cdn-1.shiprocket.in/docs/sr/Insurance-Terms-and-Conditions.pdf)
- DPDP Rules 2025: [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655), [Bar & Bench](https://www.barandbench.com/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025), [Legal500](https://www.legal500.com/intelligence/india/privacy/dpdp-act-compliance-mandate)
