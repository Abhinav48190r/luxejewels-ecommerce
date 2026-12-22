// Which store category (website menu, category pages) a product is shown under. It follows the product's
// jewellery type, so the two can never disagree. A category with a "for" or "occasion" rule (Men's
// jewellery, Wedding jewellery) is not picked here: it lists every product that matches its rule.
export type StoreCat = { id: string; slug: string; name: string; gender?: string | null; occasion?: string | null; isActive?: boolean };
export type JewelleryType = { id: string; name: string; store?: string };

/** Store category for each built-in jewellery type when none is picked on the type. */
export const STORE_OF_TYPE: Record<string, string> = {
  ring: "rings", earrings: "earrings", pendant: "pendants", necklace: "necklaces", chain: "necklaces",
  mangalsutra: "mangalsutra", bracelet: "bracelets", bangle: "bangles-kadas", anklet: "anklets", nosepin: "nose-pins",
};

const slugify = (s: unknown) => String(s ?? "").toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A category that lists products by a rule (for / occasion) instead of by jewellery type. */
export const isRuleCategory = (c: Pick<StoreCat, "gender" | "occasion">) => !!(c.gender || c.occasion);

/** The store category a jewellery type is shown under: the one picked on the type, else the usual one, else one of the same name. */
export function storeCategoryFor(type: JewelleryType | undefined | null, cats: StoreCat[]): StoreCat | null {
  if (!type) return null;
  const plain = cats.filter((c) => c.isActive !== false && !isRuleCategory(c));
  const name = slugify(type.name);
  return (
    (type.store && plain.find((c) => c.slug === type.store)) ||
    plain.find((c) => c.slug === STORE_OF_TYPE[type.id]) ||
    plain.find((c) => c.slug === name) ||
    (name ? plain.find((c) => c.slug.startsWith(name)) : undefined) ||
    null
  );
}
