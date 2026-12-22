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

/** Store category each set type is shown under. A set mixes pieces, so it follows the set type; rule categories are allowed. */
export const STORE_OF_SET: Record<string, string> = {
  HATH_PHOOL: "bracelets", COUPLE_BANDS: "wedding-jewelry", RING_BRACELET_SET: "rings", NECKLACE_EARRING_SET: "necklaces",
  NECKLACE_SET: "necklaces", BRIDAL_SET: "wedding-jewelry", BANGLE_SET: "bangles-kadas", ANKLET_SET: "anklets",
};

/** The store category a set of this type is shown under, or null (custom bundles, or the category is missing). */
export function storeCategoryForSet(kitType: string | undefined | null, cats: StoreCat[]): StoreCat | null {
  const slug = STORE_OF_SET[String(kitType || "")];
  return (slug && cats.find((c) => c.isActive !== false && c.slug === slug)) || null;
}
