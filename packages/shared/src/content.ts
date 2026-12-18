// Info pages edited in Admin → Pages (About, FAQ, Care guide…).
// The text uses a small, safe markup — no HTML is ever rendered from it:
//   ## Heading          ### Question (on the FAQ page: the paragraphs below it are the answer)
//   - list item         blank line = new paragraph
//   **bold**            [link text](https://… | /path | mailto:… | tel:…)
import { z } from "zod";

export const CONTENT_SLUGS = ["about", "faq", "contact", "size-guide", "care", "sustainability", "certifications", "press"] as const;
export type ContentSlug = (typeof CONTENT_SLUGS)[number];
export const isContentSlug = (s: unknown): s is ContentSlug => typeof s === "string" && (CONTENT_SLUGS as readonly string[]).includes(s);

export const CONTENT_BODY_MAX = 20000;

export const contentPageSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(80, "Keep the title under 80 characters"),
  eyebrow: z.string().trim().max(60, "Keep the small heading under 60 characters").optional().default(""),
  summary: z.string().trim().max(160, "Keep the search summary under 160 characters").optional().default(""),
  body: z.string().trim().min(1, "Write some text for the page").max(CONTENT_BODY_MAX, `Keep the page under ${CONTENT_BODY_MAX} characters`),
});
export type ContentPageInput = z.input<typeof contentPageSchema>;
export type ContentPageBody = z.output<typeof contentPageSchema>;

export interface ContentPage extends ContentPageBody {
  slug: ContentSlug;
  /** false while the page still shows the built-in text */
  customised: boolean;
  updatedAt: string | null;
}

// ---- built-in text: shown until the page is edited, and what "Reset" goes back to
export const DEFAULT_PAGES: Record<ContentSlug, ContentPageBody> = {
  about: {
    title: "Our Story",
    eyebrow: "About LuxeJewels",
    summary: "Fine jewellery priced live from the day's metal rate, made to order by hand.",
    body: `LuxeJewels began with a simple idea: fine jewellery should be honest. Every piece is priced live from the day's metal rate, its exact weight, and the stones you choose — so you always see what you are paying for.

## Crafted by hand

Our karigars combine traditional techniques — kundan, filigree, temple work — with modern precision setting. Each design is made to order in your chosen metal, colour and size.

## What we promise

- BIS hallmarked gold and silver, with HUID on every piece
- Certified diamonds and gemstones from IGI, GIA and SGL
- A transparent price breakdown: metal, making, stones and GST
- Lifetime cleaning and a 30-day return window`,
  },
  faq: {
    title: "Questions & Answers",
    eyebrow: "FAQ",
    summary: "How our prices work, hallmarking, delivery, returns, sizing and payment.",
    body: `## Prices

### How is the price of a piece worked out?

Each price is built from today's metal rate multiplied by the metal weight, plus making charges, the stones you choose and GST. The full breakdown is shown on every product page, so you can see what you are paying for.

### Why does the price change from day to day?

Gold and silver prices move every day. We update our metal rates daily, so the price you see is based on today's rate. Once you pay, your price is fixed.

## Quality

### Is your gold hallmarked?

Yes. Every gold piece carries the BIS hallmark and a unique 6-digit HUID, which you can check on the BIS CARE app.

### Are laboratory-grown diamonds disclosed?

Always. A laboratory-grown diamond is named as such on the product page, on your invoice and on its certificate.

## Orders and delivery

### How long does delivery take?

Pieces marked "Ready to ship" leave us within a few working days. Made-to-order pieces take longer; the expected delivery date is shown before you pay.

### Do I need an account to shop?

No. You can browse, save pieces to your wishlist and fill your bag without an account. Signing in keeps your wishlist and orders on every device.

### Do you offer cash on delivery?

Yes, for orders up to the limit shown at checkout.

## Returns and sizing

### Can I return or exchange a piece?

Yes, within the return window described in our [shipping and returns policy](/shipping).

### What if my ring doesn't fit?

Use our [size guide](/size-guide) before ordering. If the size is wrong, resizing within 30 days is free.`,
  },
  contact: {
    title: "Contact Us",
    eyebrow: "Concierge",
    summary: "Questions about a design, sizing, an order or a custom piece? Write to our concierge team.",
    body: "Questions about a design, sizing, an order or a custom piece? Our concierge team is happy to help.",
  },
  "size-guide": {
    title: "Size Guide",
    eyebrow: "Find your fit",
    summary: "Ring, bangle and chain size charts, and how to measure at home.",
    body: "Not sure of your size? Use the charts below. If you are between two sizes, choose the larger one — resizing within 30 days is free.",
  },
  care: {
    title: "Jewellery Care",
    eyebrow: "Keep it brilliant",
    summary: "How to wear, clean and store gold, silver, diamonds and pearls.",
    body: `## Everyday care

- Put jewellery on last — after perfume, lotion and hairspray
- Take it off before swimming, the gym, or cleaning
- Store each piece separately in its pouch so stones do not scratch metal

## Cleaning at home

- Gold & platinum: warm water, a drop of mild soap and a soft toothbrush
- Silver: a silver polishing cloth; avoid dips on oxidised or plated pieces
- Pearls & emeralds: wipe with a soft dry cloth only

## Professional care

Bring your piece to us once a year for a free clean, prong check and polish.`,
  },
  sustainability: {
    title: "Responsible Luxury",
    eyebrow: "Sustainability",
    summary: "Made to order, recycled metals, conflict-free diamonds and recyclable packaging.",
    body: `We make to order, so nothing is produced that no one wants. Laboratory-grown diamonds are offered on every diamond design as an alternative to mined stones.

## Our commitments

- Recycled gold and silver wherever possible
- Conflict-free natural diamonds under the Kimberley Process
- Plastic-free, recyclable packaging
- Old-gold exchange at today's rate`,
  },
  certifications: {
    title: "Certified Quality",
    eyebrow: "Certifications",
    summary: "BIS hallmark and HUID on gold, and independent certificates for diamonds and gemstones.",
    body: `## BIS hallmark & HUID

Every gold piece carries the BIS hallmark and a unique 6-digit HUID that you can verify on the BIS CARE app.

## Diamond & gemstone certificates

Larger stones come with an independent certificate from IGI, GIA, SGL or GII stating carat, colour, clarity and cut. Laboratory-grown diamonds are always disclosed as such.`,
  },
  press: {
    title: "In the Press",
    eyebrow: "Press",
    summary: "Press and collaboration enquiries.",
    body: "For press and collaboration enquiries, write to [press@luxejewels.in](mailto:press@luxejewels.in). Product images and brand assets are available on request.",
  },
};

// ---- the markup, parsed into blocks a page can render without HTML
export type Inline = { t: "text"; v: string } | { t: "b"; v: string } | { t: "a"; v: string; href: string };
export type Block =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; inlines: Inline[] }
  | { type: "ul"; items: Inline[][] };

/** Links may go to our own pages, the web, an email address or a phone number — never javascript: or data:. */
export const safeHref = (href: string): string | null => {
  const h = href.trim();
  if (/^\/(?!\/)/.test(h)) return h;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(h) && !/\s/.test(h)) return h;
  return null;
};

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(INLINE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: "text", v: text.slice(last, i) });
    if (m[1] !== undefined) out.push({ t: "b", v: m[1] });
    else {
      const href = safeHref(m[3] ?? "");
      out.push(href ? { t: "a", v: m[2] ?? "", href } : { t: "text", v: m[2] ?? "" });
    }
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", v: text.slice(last) });
  return out;
}

export function parseContent(body: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: Inline[][] | null = null;
  const flush = () => {
    if (para.length) { blocks.push({ type: "p", inlines: parseInline(para.join(" ")) }); para = []; }
    if (list) { blocks.push({ type: "ul", items: list }); list = null; }
  };
  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const h = /^(#{2,3})\s+(.+)$/.exec(line);
    if (h) { flush(); blocks.push({ type: h[1] === "##" ? "h2" : "h3", text: h[2]!.trim() }); continue; }
    const li = /^[-*]\s+(.+)$/.exec(line);
    if (li) {
      if (para.length) { blocks.push({ type: "p", inlines: parseInline(para.join(" ")) }); para = []; }
      (list ??= []).push(parseInline(li[1]!));
      continue;
    }
    if (list) { blocks.push({ type: "ul", items: list }); list = null; }
    para.push(line);
  }
  flush();
  return blocks;
}

const plain = (inlines: Inline[]) => inlines.map((x) => x.v).join("");

/** Questions (### lines) and their answers, for the FAQ page's structured data. */
export function extractFaq(blocks: Block[]): { question: string; answer: string }[] {
  const out: { question: string; answer: string }[] = [];
  let cur: { question: string; parts: string[] } | null = null;
  const done = () => { if (cur && cur.parts.length) out.push({ question: cur.question, answer: cur.parts.join(" ") }); cur = null; };
  for (const b of blocks) {
    if (b.type === "h3") { done(); cur = { question: b.text, parts: [] }; }
    else if (b.type === "h2") done();
    else if (cur) cur.parts.push(b.type === "p" ? plain(b.inlines) : b.items.map(plain).join("; "));
  }
  done();
  return out;
}
