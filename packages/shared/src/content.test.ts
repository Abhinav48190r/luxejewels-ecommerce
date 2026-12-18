import { test } from "node:test";
import assert from "node:assert/strict";
import { CONTENT_SLUGS, DEFAULT_PAGES, contentPageSchema, extractFaq, parseContent, parseInline, safeHref } from "./content.ts";

test("headings, lists and paragraphs", () => {
  const b = parseContent("Intro line one\nline two\n\n## Care\n- one\n- **two**\nAfter list\n\n### Q?\nA.");
  assert.deepEqual(b.map((x) => x.type), ["p", "h2", "ul", "p", "h3", "p"]);
  assert.deepEqual(b[0], { type: "p", inlines: [{ t: "text", v: "Intro line one line two" }] });
  assert.deepEqual((b[2] as { items: unknown[] }).items[1], [{ t: "b", v: "two" }]);
});

test("links: own pages, web, mail and phone only", () => {
  assert.equal(safeHref("/shipping"), "/shipping");
  assert.equal(safeHref("https://bis.gov.in"), "https://bis.gov.in");
  assert.equal(safeHref("mailto:a@b.in"), "mailto:a@b.in");
  assert.equal(safeHref("tel:+919876543210"), "tel:+919876543210");
  assert.equal(safeHref("javascript:alert(1)"), null);
  assert.equal(safeHref("JavaScript:alert(1)"), null);
  assert.equal(safeHref("data:text/html,x"), null);
  assert.equal(safeHref("//evil.example"), null);
  // a refused link keeps its words, without the link
  assert.deepEqual(parseInline("see [this](javascript:alert(1))"), [{ t: "text", v: "see " }, { t: "text", v: "this" }, { t: "text", v: ")" }]);
  assert.deepEqual(parseInline("[size guide](/size-guide)."), [{ t: "a", v: "size guide", href: "/size-guide" }, { t: "text", v: "." }]);
});

test("HTML stays text", () => {
  const b = parseContent("<script>alert(1)</script> <b>x</b>");
  assert.deepEqual(b, [{ type: "p", inlines: [{ t: "text", v: "<script>alert(1)</script> <b>x</b>" }] }]);
});

test("FAQ pairs come from ### questions", () => {
  const faq = extractFaq(parseContent("## Group\n\n### One?\nFirst.\n\nMore.\n\n### Empty?\n## Next\n### Two?\n- a\n- b"));
  assert.deepEqual(faq, [{ question: "One?", answer: "First. More." }, { question: "Two?", answer: "a; b" }]);
  assert.ok(extractFaq(parseContent(DEFAULT_PAGES.faq.body)).length >= 8);
});

test("every built-in page is valid", () => {
  for (const slug of CONTENT_SLUGS) assert.ok(contentPageSchema.safeParse(DEFAULT_PAGES[slug]).success, slug);
  assert.equal(contentPageSchema.safeParse({ title: "Hi", body: "x" }).success, false);
});
