// apps/api/prisma/seedMasters.js
// Idempotent — safe to run multiple times

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// ============================================
// DATA DEFINITIONS
// ============================================

const JEWELLERY_TYPES = [
  { name: "Ring", slug: "ring", icon: "circle", sortOrder: 1 },
  { name: "Necklace", slug: "necklace", icon: "gem", sortOrder: 2 },
  { name: "Earring", slug: "earring", icon: "sparkle", sortOrder: 3 },
  { name: "Bangle", slug: "bangle", icon: "circle-dot", sortOrder: 4 },
  { name: "Bracelet", slug: "bracelet", icon: "link", sortOrder: 5 },
  { name: "Pendant", slug: "pendant", icon: "droplet", sortOrder: 6 },
  { name: "Chain", slug: "chain", icon: "link-2", sortOrder: 7 },
  { name: "Anklet", slug: "anklet", icon: "sparkles", sortOrder: 8 },
  { name: "Ear Drops", slug: "ear-drops", icon: "droplets", sortOrder: 9 },
  { name: "Mangalsutra", slug: "mangalsutra", icon: "heart", sortOrder: 10 },
];

const METALS = [
  {
    metalType: "Gold",
    karat: "24K",
    purityFactor: 0.999,
    ratePerGram: 6850,
    marginPerGram: 45,
    defaultWastage: 8,
    purityLabel: "999 Pure",
  },
  {
    metalType: "Gold",
    karat: "22K",
    purityFactor: 0.916,
    ratePerGram: 6850,
    marginPerGram: 45,
    defaultWastage: 8,
    purityLabel: "916 Hallmarked",
  },
  {
    metalType: "Gold",
    karat: "18K",
    purityFactor: 0.75,
    ratePerGram: 6850,
    marginPerGram: 45,
    defaultWastage: 8,
    purityLabel: "750 Hallmarked",
  },
  {
    metalType: "Gold",
    karat: "14K",
    purityFactor: 0.583,
    ratePerGram: 6850,
    marginPerGram: 45,
    defaultWastage: 8,
    purityLabel: "585 Hallmarked",
  },
  {
    metalType: "Silver",
    karat: "925",
    purityFactor: 0.925,
    ratePerGram: 92,
    marginPerGram: 8,
    defaultWastage: 5,
    purityLabel: "Sterling Silver",
  },
  {
    metalType: "Silver",
    karat: "999",
    purityFactor: 0.999,
    ratePerGram: 92,
    marginPerGram: 8,
    defaultWastage: 5,
    purityLabel: "Fine Silver",
  },
  {
    metalType: "Platinum",
    karat: "950",
    purityFactor: 0.95,
    ratePerGram: 2950,
    marginPerGram: 120,
    defaultWastage: 5,
    purityLabel: "950 Platinum",
  },
];

const MATERIAL_COLORS = [
  { name: "Yellow Gold", hexCode: "#D4AF37", sortOrder: 1 },
  { name: "Rose Gold", hexCode: "#B76E79", sortOrder: 2 },
  { name: "White Gold", hexCode: "#E8E8E8", sortOrder: 3 },
  { name: "Silver", hexCode: "#C0C0C0", sortOrder: 4 },
  { name: "Platinum White", hexCode: "#E5E4E2", sortOrder: 5 },
  { name: "Two-Tone", hexCode: "#D4AF37", sortOrder: 6 },
  { name: "Black Rhodium", hexCode: "#2C2C2C", sortOrder: 7 },
];

const MAKING_CHARGES = [
  {
    name: "Gold Standard",
    appliesTo: "Gold",
    model: "FLAT_PER_GRAM",
    valuePerGram: 1400,
    minCharge: 800,
    description: "Standard 22K gold making charge",
  },
  {
    name: "Gold Premium",
    appliesTo: "Gold",
    model: "FLAT_PER_GRAM",
    valuePerGram: 2200,
    minCharge: 1500,
    description: "Intricate designs, hand-crafted",
  },
  {
    name: "Enamel Gold",
    appliesTo: "Enamel Gold",
    model: "FLAT_PER_GRAM",
    valuePerGram: 1550,
    minCharge: 900,
  },
  {
    name: "Silver Standard",
    appliesTo: "Silver",
    model: "FLAT_PER_GRAM",
    valuePerGram: 50,
    minCharge: 100,
  },
  {
    name: "Platinum Standard",
    appliesTo: "Platinum",
    model: "FLAT_PER_GRAM",
    valuePerGram: 300,
    minCharge: 200,
  },
  {
    name: "Diamond Studded",
    appliesTo: "Diamond Studded",
    model: "PERCENT_OF_METAL",
    valuePerGram: 12,
    description: "12% of metal value",
  },
];

const PRODUCT_STYLES = [
  { name: "Solitaire", slug: "solitaire", sortOrder: 1 },
  { name: "Halo", slug: "halo", sortOrder: 2 },
  { name: "Cluster", slug: "cluster", sortOrder: 3 },
  { name: "Antique", slug: "antique", sortOrder: 4 },
  { name: "Temple", slug: "temple", sortOrder: 5 },
  { name: "Fusion", slug: "fusion", sortOrder: 6 },
  { name: "Kundan", slug: "kundan", sortOrder: 7 },
  { name: "Meenakari", slug: "meenakari", sortOrder: 8 },
  { name: "Pavé", slug: "pave", sortOrder: 9 },
  { name: "Tension Set", slug: "tension-set", sortOrder: 10 },
];

const STONES = [
  {
    name: "Diamond",
    slug: "diamond",
    category: "Natural",
    origin: "South Africa",
    defaultRatePerCarat: 250000,
    defaultClarity: "VS1",
    defaultColorGrade: "D-F",
    defaultShape: "Round Brilliant",
    certification: "GIA",
    sortOrder: 1,
  },
  {
    name: "Lab-Grown Diamond",
    slug: "lab-grown-diamond",
    category: "Lab-Grown",
    origin: "Lab",
    defaultRatePerCarat: 45000,
    defaultClarity: "VVS1",
    defaultColorGrade: "D-F",
    defaultShape: "Round Brilliant",
    certification: "IGI",
    sortOrder: 2,
  },
  {
    name: "Moissanite",
    slug: "moissanite",
    category: "Lab-Grown",
    origin: "Lab",
    defaultRatePerCarat: 8000,
    defaultClarity: "VVS",
    defaultColorGrade: "D-E",
    defaultShape: "Round",
    certification: "IGI",
    sortOrder: 3,
  },
  {
    name: "Ruby",
    slug: "ruby",
    category: "Natural",
    origin: "Myanmar",
    defaultRatePerCarat: 85000,
    defaultClarity: "VVS",
    defaultColorGrade: "Pigeon Blood",
    defaultShape: "Oval",
    certification: "GIA",
    sortOrder: 4,
  },
  {
    name: "Emerald",
    slug: "emerald",
    category: "Natural",
    origin: "Colombia",
    defaultRatePerCarat: 95000,
    defaultClarity: "VVS",
    defaultColorGrade: "Vivid Green",
    defaultShape: "Emerald Cut",
    certification: "GIA",
    sortOrder: 5,
  },
  {
    name: "Sapphire",
    slug: "sapphire",
    category: "Natural",
    origin: "Sri Lanka",
    defaultRatePerCarat: 55000,
    defaultClarity: "VVS",
    defaultColorGrade: "Royal Blue",
    defaultShape: "Oval",
    certification: "GIA",
    sortOrder: 6,
  },
  {
    name: "Pearl",
    slug: "pearl",
    category: "Organic",
    origin: "Japan",
    defaultRatePerCarat: 2500,
    defaultClarity: "AAA",
    defaultColorGrade: "White",
    defaultShape: "Round",
    certification: "IGI",
    sortOrder: 7,
  },
  {
    name: "Amethyst",
    slug: "amethyst",
    category: "Natural",
    origin: "Brazil",
    defaultRatePerCarat: 800,
    defaultClarity: "VVS",
    defaultColorGrade: "Purple",
    defaultShape: "Round",
    sortOrder: 8,
  },
  {
    name: "Topaz",
    slug: "topaz",
    category: "Natural",
    origin: "Brazil",
    defaultRatePerCarat: 600,
    defaultClarity: "VS",
    defaultColorGrade: "Sky Blue",
    defaultShape: "Oval",
    sortOrder: 9,
  },
  {
    name: "Opal",
    slug: "opal",
    category: "Natural",
    origin: "Australia",
    defaultRatePerCarat: 3500,
    defaultClarity: "AAA",
    defaultColorGrade: "Play of Color",
    defaultShape: "Cabochon",
    sortOrder: 10,
  },
  {
    name: "Aquamarine",
    slug: "aquamarine",
    category: "Natural",
    origin: "Brazil",
    defaultRatePerCarat: 1800,
    defaultClarity: "VS",
    defaultColorGrade: "Light Blue",
    defaultShape: "Emerald Cut",
    sortOrder: 11,
  },
  {
    name: "Tanzanite",
    slug: "tanzanite",
    category: "Natural",
    origin: "Tanzania",
    defaultRatePerCarat: 12000,
    defaultClarity: "VVS",
    defaultColorGrade: "Violet Blue",
    defaultShape: "Cushion",
    certification: "GIA",
    sortOrder: 12,
  },
];

const STONE_SHAPES = [
  { name: "Round", slug: "round", sortOrder: 1 },
  { name: "Round Brilliant", slug: "round-brilliant", sortOrder: 2 },
  { name: "Princess", slug: "princess", sortOrder: 3 },
  { name: "Oval", slug: "oval", sortOrder: 4 },
  { name: "Pear", slug: "pear", sortOrder: 5 },
  { name: "Marquise", slug: "marquise", sortOrder: 6 },
  { name: "Emerald Cut", slug: "emerald-cut", sortOrder: 7 },
  { name: "Cushion", slug: "cushion", sortOrder: 8 },
  { name: "Heart", slug: "heart", sortOrder: 9 },
  { name: "Asscher", slug: "asscher", sortOrder: 10 },
  { name: "Radiant", slug: "radiant", sortOrder: 11 },
  { name: "Baguette", slug: "baguette", sortOrder: 12 },
  { name: "Trillion", slug: "trillion", sortOrder: 13 },
];

const RING_SIZES = [
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
];
const CHAIN_LENGTHS = ['16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"'];
const BRACELET_SIZES = ['6"', '6.5"', '7"', '7.5"', '8"', '8.5"', '9"'];
const BANGLE_SIZES = ["2.4", "2.6", "2.8"];

const OCCASIONS = [
  { name: "Wedding", slug: "wedding", sortOrder: 1 },
  { name: "Bridal", slug: "bridal", sortOrder: 2 },
  { name: "Engagement", slug: "engagement", sortOrder: 3 },
  { name: "Anniversary", slug: "anniversary", sortOrder: 4 },
  { name: "Birthday", slug: "birthday", sortOrder: 5 },
  {
    name: "Festive",
    slug: "festive",
    season: "Diwali, Dhanteras",
    sortOrder: 6,
  },
  { name: "Daily Wear", slug: "daily-wear", sortOrder: 7 },
  { name: "Party", slug: "party", sortOrder: 8 },
  { name: "Casual", slug: "casual", sortOrder: 9 },
];

const RETURN_POLICIES = [
  {
    name: "Standard 7-Day Return",
    returnDays: 7,
    refundType: "FULL",
    conditions: "Item must be unworn with original tags and packaging intact.",
    appliesTo: "All",
    isDefault: true,
  },
  {
    name: "Extended 15-Day Return",
    returnDays: 15,
    refundType: "FULL",
    conditions: "Applicable to select premium products.",
    appliesTo: "Premium",
  },
  {
    name: "Exchange Only",
    returnDays: 15,
    refundType: "EXCHANGE_ONLY",
    conditions: "Exchange for equal or higher value only.",
    appliesTo: "Custom Orders",
  },
  {
    name: "Non-Returnable",
    returnDays: 0,
    refundType: "NONE",
    conditions: "Custom-made & engraved items are non-returnable.",
    appliesTo: "Custom",
  },
];

const KARIGARS = [
  {
    name: "Ramesh Soni",
    phone: "+91 9876543210",
    location: "Jaipur, Rajasthan",
    expertise: "Kundan, Meenakari",
    commissionPercent: 8,
  },
  {
    name: "Suresh Verma",
    phone: "+91 9876543211",
    location: "Mumbai, Maharashtra",
    expertise: "Diamond Setting",
    commissionPercent: 12,
  },
  {
    name: "Mahesh Patel",
    phone: "+91 9876543212",
    location: "Ahmedabad, Gujarat",
    expertise: "Gold Chain Making",
    commissionPercent: 6,
  },
];

// ============================================
// MAIN SEED
// ============================================
async function main() {
  console.log("🌱 Seeding Master Panel data...\n");

  // ============================================
  // 1. JEWELLERY TYPES
  // ============================================
  for (const item of JEWELLERY_TYPES) {
    await prisma.jewelleryType.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Jewellery Types: ${JEWELLERY_TYPES.length}`);

  // ============================================
  // 2. METALS
  // ============================================
  for (const m of METALS) {
    const existing = await prisma.metalMaster.findUnique({
      where: { metalType_karat: { metalType: m.metalType, karat: m.karat } },
    });
    if (!existing) {
      const created = await prisma.metalMaster.create({ data: m });
      await prisma.metalRateHistory.create({
        data: {
          metalMasterId: created.id,
          ratePerGram: created.ratePerGram,
          marginPerGram: created.marginPerGram,
          note: "Initial seed",
        },
      });
    }
  }
  console.log(`✅ Metal Master: ${METALS.length}`);

  // ============================================
  // 3. MATERIAL COLORS
  // ============================================
  for (const item of MATERIAL_COLORS) {
    await prisma.materialColor.upsert({
      where: { name: item.name },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Material Colors: ${MATERIAL_COLORS.length}`);

  // ============================================
  // 4. MAKING CHARGES
  // ============================================
  for (const item of MAKING_CHARGES) {
    await prisma.makingChargeMaster.upsert({
      where: { name: item.name },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Making Charges: ${MAKING_CHARGES.length}`);

  // ============================================
  // 5. PRODUCT STYLES
  // ============================================
  for (const item of PRODUCT_STYLES) {
    await prisma.productStyle.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Product Styles: ${PRODUCT_STYLES.length}`);

  // ============================================
  // 6. STONES
  // ============================================
  for (const item of STONES) {
    await prisma.stoneMaster.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Stones: ${STONES.length}`);

  // ============================================
  // 7. STONE SHAPES
  // ============================================
  for (const item of STONE_SHAPES) {
    await prisma.stoneShape.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Stone Shapes: ${STONE_SHAPES.length}`);

  // ============================================
  // 8. SIZES
  // ============================================
  let sizeCount = 0;
  for (const val of RING_SIZES) {
    await prisma.sizeMaster.upsert({
      where: { type_value: { type: "RING", value: val } },
      update: {},
      create: {
        type: "RING",
        value: val,
        displayValue: `Size ${val}`,
        sortOrder: parseInt(val),
      },
    });
    sizeCount++;
  }
  for (const val of CHAIN_LENGTHS) {
    await prisma.sizeMaster.upsert({
      where: { type_value: { type: "CHAIN", value: val } },
      update: {},
      create: {
        type: "CHAIN",
        value: val,
        displayValue: val,
        sortOrder: parseInt(val),
      },
    });
    sizeCount++;
  }
  for (const val of BRACELET_SIZES) {
    await prisma.sizeMaster.upsert({
      where: { type_value: { type: "BRACELET", value: val } },
      update: {},
      create: {
        type: "BRACELET",
        value: val,
        displayValue: val,
        sortOrder: Math.round(parseFloat(val) * 10),
      },
    });
    sizeCount++;
  }
  for (const val of BANGLE_SIZES) {
    await prisma.sizeMaster.upsert({
      where: { type_value: { type: "BANGLE", value: val } },
      update: {},
      create: {
        type: "BANGLE",
        value: val,
        displayValue: `${val}"`,
        sortOrder: Math.round(parseFloat(val) * 10),
      },
    });
    sizeCount++;
  }
  console.log(`✅ Sizes: ${sizeCount}`);

  // ============================================
  // 9. SIZE-WEIGHT FACTORS (Ring × Gold sample)
  // ============================================
  const factors = RING_SIZES.map((val) => {
    const v = parseFloat(val);
    // Linear interpolation: size 3 = 0.85x, size 15 = 1.45x
    const factor = 0.85 + ((v - 3) / 12) * 0.6;
    return {
      sizeType: "RING",
      sizeValue: val,
      metalType: "Gold",
      weightFactor: Math.round(factor * 100) / 100,
    };
  });
  for (const f of factors) {
    await prisma.sizeWeightFactor.upsert({
      where: {
        sizeType_sizeValue_metalType: {
          sizeType: f.sizeType,
          sizeValue: f.sizeValue,
          metalType: f.metalType,
        },
      },
      update: {},
      create: f,
    });
  }
  console.log(`✅ Size-Weight Factors: ${factors.length}`);

  // ============================================
  // 10. OCCASIONS
  // ============================================
  for (const item of OCCASIONS) {
    await prisma.occasionMaster.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Occasions: ${OCCASIONS.length}`);

  // ============================================
  // 11. RETURN POLICIES
  // ============================================
  for (const item of RETURN_POLICIES) {
    await prisma.returnPolicy.upsert({
      where: { name: item.name },
      update: {},
      create: item,
    });
  }
  console.log(`✅ Return Policies: ${RETURN_POLICIES.length}`);

  // ============================================
  // 12. KARIGARS
  // ============================================
  const existingKarigars = await prisma.karigar.count();
  if (existingKarigars === 0) {
    for (const k of KARIGARS) {
      await prisma.karigar.create({ data: k });
    }
  }
  console.log(`✅ Karigars: ${KARIGARS.length}`);

  console.log("\n🎉 Master Panel seed completed!\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
