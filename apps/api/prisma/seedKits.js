// apps/api/prisma/seedKits.js
// Idempotent — safe to run multiple times

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting kits seed process...");

  // ============================================
  // CLEANUP — Remove existing kits (cascade removes components, images, etc.)
  // ============================================
  const existingKits = await prisma.productKit.findMany({
    select: { id: true, slug: true },
  });

  for (const k of existingKits) {
    // Safety: remove dependent records first
    await prisma.cartItem.deleteMany({ where: { kitId: k.id } });
    await prisma.wishlistItem.deleteMany({ where: { kitId: k.id } });
    await prisma.productKit.delete({ where: { id: k.id } });
  }
  console.log(`🔄 Cleared ${existingKits.length} existing kit(s)`);

  // ============================================
  // FETCH REFERENCE DATA
  // ============================================
  const categories = await prisma.category.findMany({
    select: { id: true, slug: true },
  });
  const categoriesMap = Object.fromEntries(
    categories.map((c) => [c.slug, c.id]),
  );

  const collections = await prisma.collection.findMany({
    select: { id: true, slug: true },
  });
  const collectionsMap = Object.fromEntries(
    collections.map((c) => [c.slug, c.id]),
  );

  const products = await prisma.product.findMany({
    select: { id: true, slug: true, name: true },
  });
  const productsMap = Object.fromEntries(products.map((p) => [p.slug, p]));

  // ============================================
  // HELPER: resolve collection IDs from slugs
  // ============================================
  const resolveCollectionIds = (slugs = []) =>
    slugs.map((s) => collectionsMap[s]).filter(Boolean);

  // ============================================
  // KIT DEFINITIONS
  // ============================================
  const kits = [
    // ============================================
    // 1. ROYAL BRIDAL SET (Gold 18K)
    // Necklace + Earrings + Ring
    // ============================================
    {
      name: "Royal Bridal Set",
      slug: "royal-bridal-set",
      description:
        "A complete bridal ensemble featuring a rose gold pearl necklace, sapphire drop earrings, and a classic diamond ring — the perfect combination for your wedding day.",
      shortDescription: "Complete bridal trio — necklace, earrings & ring",
      kitType: "BRIDAL_SET",
      categoryId: categoriesMap["wedding-jewelry"] || null,
      brand: "LuxeJewels",

      basePrice: 7500.0,
      compareAtPrice: 9000.0,
      discount: 16.67,

      // Aggregated weights
      metalNetWeight: 20.5,
      totalMetalWeight: 20.5,
      stoneWeight: 2.5,
      otherWeight: 0,
      grossWeight: 23.0,

      // Making charge config
      makingChargeModel: "PERCENT_OF_METAL",
      makingChargeValue: 12,
      wastagePercent: 8,
      isHallmarked: true,

      // Metal info
      metalType: "Gold",
      metalPurity: "18K",
      metalKarat: "18K",
      metalColor: "Rose Gold",

      // Stone info (aggregate)
      stoneType: "Diamond",
      stoneShape: "Round",

      // Certification
      certification: "BIS",
      certificationNo: "BIS-BRIDAL-001",
      hallmark: "BIS 750",

      // Flags
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,

      occasion: "Wedding",
      careInstructions:
        "Store in a dry pouch. Avoid contact with perfume and water.",
      warranty: "Lifetime plating warranty",
      madeIn: "India",

      components: [
        {
          productSlug: "rose-gold-pearl-necklace",
          role: "NECKLACE",
          groupIdentifier: "main",
          displayLabel: "Pearl Necklace",
          sortOrder: 1,
          quantity: 1,
        },
        {
          productSlug: "sapphire-drop-earrings",
          role: "EARRING",
          groupIdentifier: "main",
          displayLabel: "Sapphire Earrings",
          sortOrder: 2,
          quantity: 1,
        },
        {
          productSlug: "classic-diamond-ring",
          role: "RING",
          groupIdentifier: "main",
          displayLabel: "Diamond Ring",
          sortOrder: 3,
          quantity: 1,
          fingerSlot: 3,
        },
      ],

      images: [
        {
          url: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a",
          altText: "Royal Bridal Set",
          isPrimary: true,
          sortOrder: 0,
        },
      ],

      collections: [
        "bridal-collection",
        "wedding-collection",
        "luxury-collection",
      ],
    },

    // ============================================
    // 2. PLATINUM COUPLE BANDS
    // Two matching bands
    // ============================================
    {
      name: "Platinum Couple Bands",
      slug: "platinum-couple-bands",
      description:
        "A beautifully matched pair of platinum bands — one for him, one for her. Symbolizing eternal love with timeless elegance.",
      shortDescription: "Matching pair of platinum wedding bands",
      kitType: "COUPLE_BANDS",
      categoryId: categoriesMap["wedding-jewelry"] || null,
      brand: "LuxeJewels",

      basePrice: 14500.0,
      compareAtPrice: 17000.0,
      discount: 14.7,

      metalNetWeight: 10.2,
      totalMetalWeight: 10.2,
      stoneWeight: 0,
      otherWeight: 0,
      grossWeight: 10.2,

      makingChargeModel: "PERCENT_OF_METAL",
      makingChargeValue: 12,
      wastagePercent: 5,
      isHallmarked: true,

      metalType: "Platinum",
      metalPurity: "950",
      metalKarat: "950",
      metalColor: "White",

      certification: "BIS",
      certificationNo: "BIS-PT-COUPLE-001",
      hallmark: "BIS 950",

      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,

      occasion: "Wedding",
      warranty: "Lifetime",
      madeIn: "India",

      components: [
        {
          componentName: "Men's Platinum Band",
          componentSku: "KIT-PT-M-8",
          role: "MENS_BAND",
          groupIdentifier: "him",
          displayLabel: "His Band",
          metalNetWeight: 5.4,
          componentMetalType: "Platinum",
          componentMetalKarat: "950",
          componentMetalColor: "White",
          sortOrder: 1,
          quantity: 1,
        },
        {
          componentName: "Women's Platinum Band",
          componentSku: "KIT-PT-W-6",
          role: "WOMENS_BAND",
          groupIdentifier: "her",
          displayLabel: "Her Band",
          metalNetWeight: 4.8,
          componentMetalType: "Platinum",
          componentMetalKarat: "950",
          componentMetalColor: "White",
          sortOrder: 2,
          quantity: 1,
        },
      ],

      images: [
        {
          url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e",
          altText: "Platinum Couple Bands",
          isPrimary: true,
          sortOrder: 0,
        },
      ],

      collections: ["wedding-collection", "luxury-collection"],
    },

    // ============================================
    // 3. TRADITIONAL HATH PHOOL (Gold 18K)
    // Hand jewelry — chain + bracelet + ring
    // ============================================
    {
      name: "Traditional Hath Phool",
      slug: "traditional-hath-phool",
      description:
        "An intricately crafted Hath Phool that adorns the hand with a delicate chain, bracelet, and ring — a timeless piece of Indian bridal jewelry.",
      shortDescription: "Hand jewelry with chain, bracelet & ring",
      kitType: "HATH_PHOOL",
      categoryId: categoriesMap["wedding-jewelry"] || null,
      brand: "LuxeJewels",

      basePrice: 6500.0,
      compareAtPrice: 7800.0,
      discount: 16.67,

      metalNetWeight: 19.5,
      totalMetalWeight: 19.5,
      stoneWeight: 0,
      otherWeight: 0,
      grossWeight: 19.5,

      makingChargeModel: "PERCENT_OF_METAL",
      makingChargeValue: 14,
      wastagePercent: 8,
      isHallmarked: true,

      metalType: "Gold",
      metalPurity: "18K",
      metalKarat: "18K",
      metalColor: "Yellow Gold",

      certification: "BIS",
      certificationNo: "BIS-HATH-001",
      hallmark: "BIS 750",

      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      isActive: true,

      occasion: "Wedding",
      madeIn: "India",

      components: [
        {
          componentName: "Gold Chain (Hand)",
          componentSku: "KIT-HP-CHAIN",
          role: "CHAIN",
          groupIdentifier: "chain",
          displayLabel: "Hand Chain",
          metalNetWeight: 7.0,
          componentMetalType: "Gold",
          componentMetalKarat: "18K",
          sortOrder: 1,
          quantity: 1,
        },
        {
          componentName: "Gold Bracelet",
          componentSku: "KIT-HP-BRC",
          role: "BRACELET",
          groupIdentifier: "bracelet",
          displayLabel: "Bracelet",
          metalNetWeight: 9.0,
          componentMetalType: "Gold",
          componentMetalKarat: "18K",
          sortOrder: 2,
          quantity: 1,
        },
        {
          componentName: "Gold Ring",
          componentSku: "KIT-HP-RING",
          role: "RING",
          groupIdentifier: "ring",
          displayLabel: "Attached Ring",
          metalNetWeight: 3.5,
          componentMetalType: "Gold",
          componentMetalKarat: "18K",
          sortOrder: 3,
          quantity: 1,
          fingerSlot: 3,
        },
      ],

      images: [
        {
          url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f",
          altText: "Traditional Hath Phool",
          isPrimary: true,
          sortOrder: 0,
        },
      ],

      collections: ["bridal-collection", "wedding-collection"],
    },

    // ============================================
    // 4. EVERYDAY ELEGANCE SET (Gold 18K)
    // Necklace + Earrings — everyday wear
    // ============================================
    {
      name: "Everyday Elegance Set",
      slug: "everyday-elegance-set",
      description:
        "A refined necklace and earring set designed for daily elegance. Lightweight and comfortable, perfect for office or casual outings.",
      shortDescription: "Gold necklace & earring set for everyday wear",
      kitType: "NECKLACE_EARRING_SET",
      categoryId: categoriesMap["necklaces"] || null,
      brand: "LuxeJewels",

      basePrice: 4800.0,
      compareAtPrice: 5800.0,
      discount: 17.24,

      metalNetWeight: 17.3,
      totalMetalWeight: 17.3,
      stoneWeight: 0.3,
      otherWeight: 0,
      grossWeight: 17.6,

      makingChargeModel: "PERCENT_OF_METAL",
      makingChargeValue: 10,
      wastagePercent: 8,
      isHallmarked: true,

      metalType: "Gold",
      metalPurity: "18K",
      metalKarat: "18K",
      metalColor: "Rose Gold",

      stoneType: "Pearl",
      stoneShape: "Round",

      certification: "BIS",
      certificationNo: "BIS-ELEGANCE-001",
      hallmark: "BIS 750",

      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      isActive: true,

      occasion: "Casual",
      madeIn: "India",

      components: [
        {
          productSlug: "rose-gold-pearl-necklace",
          role: "NECKLACE",
          groupIdentifier: "main",
          displayLabel: "Pearl Necklace",
          sortOrder: 1,
          quantity: 1,
        },
        {
          productSlug: "sapphire-drop-earrings",
          role: "EARRING",
          groupIdentifier: "main",
          displayLabel: "Drop Earrings",
          sortOrder: 2,
          quantity: 1,
        },
      ],

      images: [
        {
          url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f",
          altText: "Everyday Elegance Set",
          isPrimary: true,
          sortOrder: 0,
        },
      ],

      collections: ["everyday-jewelry", "new-arrivals"],
    },
  ];

  // ============================================
  // CREATE KITS
  // ============================================
  for (const kitData of kits) {
    const {
      components = [],
      images = [],
      collections: collectionSlugs = [],
      ...kitFields
    } = kitData;

    // Build components array (link to product if slug present)
    const componentCreates = components.map((c, idx) => {
      const product = c.productSlug ? productsMap[c.productSlug] : null;

      return {
        productId: product ? product.id : null,
        variantId: null,
        componentName: c.componentName || (product ? product.name : null),
        componentDescription: null,
        componentImageUrl: null,
        componentSku: c.componentSku || null,
        componentPrice: c.componentPrice ?? null,
        componentWeight: c.componentWeight ?? null,
        metalNetWeight: c.metalNetWeight ?? null,
        stoneWeight: c.stoneWeight ?? null,
        otherWeight: c.otherWeight ?? null,
        grossWeight: c.grossWeight ?? null,
        makingChargeValue: c.makingChargeValue ?? null,
        wastagePercent: c.wastagePercent ?? null,
        componentMetalType: c.componentMetalType || null,
        componentMetalKarat: c.componentMetalKarat || null,
        componentMetalColor: c.componentMetalColor || null,
        componentStoneType: c.componentStoneType || null,
        componentStoneCarat: c.componentStoneCarat ?? null,
        componentStoneCount: c.componentStoneCount ?? null,
        role: c.role,
        groupIdentifier: c.groupIdentifier || null,
        fingerSlot: c.fingerSlot ?? null,
        sortOrder: c.sortOrder ?? idx,
        quantity: c.quantity ?? 1,
        displayLabel: c.displayLabel || null,
        notes: c.notes || null,
        extraData: c.extraData ?? null,
        isOptional: c.isOptional ?? false,
      };
    });

    const collectionIds = resolveCollectionIds(collectionSlugs);

    const kit = await prisma.productKit.create({
      data: {
        ...kitFields,
        images:
          images.length > 0
            ? {
                create: images.map((img, idx) => ({
                  url: img.url,
                  publicId: img.publicId || null,
                  altText: img.altText || kitFields.name,
                  sortOrder: img.sortOrder ?? idx,
                  isPrimary: img.isPrimary ?? idx === 0,
                })),
              }
            : undefined,
        components:
          componentCreates.length > 0
            ? { create: componentCreates }
            : undefined,
        collections:
          collectionIds.length > 0
            ? {
                create: collectionIds.map((cid) => ({
                  collection: { connect: { id: cid } },
                })),
              }
            : undefined,
      },
      include: {
        images: true,
        components: true,
        collections: true,
      },
    });

    console.log(
      `✅ Kit created: ${kit.name} (${kit.components.length} components)`,
    );
  }

  console.log("");
  console.log("✅ Kits seed process completed successfully!");
  console.log("");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding kits:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
