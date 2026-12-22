// ============================================================
// Store categories follow the jewellery type (product form no longer asks for one).
//   node scripts/linkStoreCategories.js
// 1. Gives the demo's audience/occasion categories their rule, if they have none yet:
//    Men's Jewelry = for Men, Wedding Jewelry = Wedding, Engagement Rings = Engagement inside Rings.
// 2. Files every product under the store category of its jewellery type.
// Safe to run again: it only changes what is not already right.
// ============================================================
import "dotenv/config";
import prisma from "../src/config/database.js";
import { getEngine } from "../src/pricing/masterStore.js";
import { storeCategoryFor } from "@luxe/shared/storeCategory";

export const RULES = { "mens-jewelry": { gender: "Men" }, "wedding-jewelry": { occasion: "Wedding" }, "engagement-rings": { occasion: "Engagement", parent: "rings" } };

export async function applyRules(log = console.log) {
  const cats = await prisma.category.findMany();
  for (const [slug, r] of Object.entries(RULES)) {
    const c = cats.find((x) => x.slug === slug);
    if (!c || c.gender || c.occasion) continue;
    const parentId = r.parent ? cats.find((x) => x.slug === r.parent)?.id ?? null : null;
    await prisma.category.update({ where: { id: c.id }, data: { gender: r.gender ?? null, occasion: r.occasion ?? null, ...(parentId ? { parentId } : {}) } });
    log(`rule set: ${c.name}`);
  }
}

async function relink() {
  const E = await getEngine();
  const cats = await prisma.category.findMany({ where: { isActive: true } });
  const products = await prisma.product.findMany({ select: { id: true, name: true, categoryId: true, pricingSpec: true } });
  let moved = 0;
  for (const p of products) {
    const type = (E.M.cats || []).find((c) => c.id === p.pricingSpec?.cat);
    const store = storeCategoryFor(type, cats);
    if (!store) { console.log(`left as is: ${p.name} (${type ? type.name : "no jewellery type"} has no store category)`); continue; }
    if (store.id === p.categoryId) continue;
    await prisma.product.update({ where: { id: p.id }, data: { categoryId: store.id } });
    console.log(`${p.name}: now under ${store.name}`);
    moved++;
  }
  console.log(`${moved} product(s) moved`);
}

if (process.argv[1] && process.argv[1].endsWith("linkStoreCategories.js")) {
  await applyRules();
  await relink();
  await prisma.$disconnect();
}
