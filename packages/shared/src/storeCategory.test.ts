import test from "node:test";
import assert from "node:assert/strict";
import { storeCategoryFor, isRuleCategory } from "./storeCategory.ts";

const cats = [
  { id: "1", slug: "rings", name: "Rings" },
  { id: "2", slug: "engagement-rings", name: "Engagement Rings", occasion: "Engagement" },
  { id: "3", slug: "mens-jewelry", name: "Men's Jewelry", gender: "Men" },
  { id: "4", slug: "bangles-kadas", name: "Bangles & Kadas" },
  { id: "5", slug: "necklaces", name: "Necklaces" },
  { id: "6", slug: "temple", name: "Temple" },
];

test("a jewellery type finds its store category", () => {
  assert.equal(storeCategoryFor({ id: "ring", name: "Rings" }, cats)?.slug, "rings");
  assert.equal(storeCategoryFor({ id: "bangle", name: "Bangles" }, cats)?.slug, "bangles-kadas");
  assert.equal(storeCategoryFor({ id: "chain", name: "Chains" }, cats)?.slug, "necklaces");
  assert.equal(storeCategoryFor({ id: "x", name: "Temple" }, cats)?.slug, "temple"); // a new type, same name
});

test("the category picked on the type wins; rule categories are never picked", () => {
  assert.equal(storeCategoryFor({ id: "ring", name: "Rings", store: "temple" }, cats)?.slug, "temple");
  assert.equal(storeCategoryFor({ id: "ring", name: "Rings", store: "engagement-rings" }, cats)?.slug, "rings");
  assert.equal(storeCategoryFor({ id: "coins", name: "Coins" }, cats), null);
  assert.ok(isRuleCategory(cats[2]) && !isRuleCategory(cats[0]));
});
