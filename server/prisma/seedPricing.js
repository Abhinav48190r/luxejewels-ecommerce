import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// ============================================
// REALISTIC 2026 MARKET RATES (₹/gram)
// ============================================
const DEFAULT_RATES = [
  // GOLD
  {
    metalType: "Gold",
    purity: "24K",
    purityFactor: 0.999,
    ratePerGram: 6850,
    jewellerMargin: 45,
    defaultWastage: 8,
  },
  {
    metalType: "Gold",
    purity: "22K",
    purityFactor: 0.916,
    ratePerGram: 6850,
    jewellerMargin: 45,
    defaultWastage: 8,
  },
  {
    metalType: "Gold",
    purity: "18K",
    purityFactor: 0.75,
    ratePerGram: 6850,
    jewellerMargin: 45,
    defaultWastage: 8,
  },
  {
    metalType: "Gold",
    purity: "14K",
    purityFactor: 0.583,
    ratePerGram: 6850,
    jewellerMargin: 45,
    defaultWastage: 8,
  },

  // SILVER
  {
    metalType: "Silver",
    purity: "925",
    purityFactor: 0.925,
    ratePerGram: 92,
    jewellerMargin: 8,
    defaultWastage: 5,
  },
  {
    metalType: "Silver",
    purity: "999",
    purityFactor: 0.999,
    ratePerGram: 92,
    jewellerMargin: 8,
    defaultWastage: 5,
  },

  // PLATINUM
  {
    metalType: "Platinum",
    purity: "950",
    purityFactor: 0.95,
    ratePerGram: 2950,
    jewellerMargin: 120,
    defaultWastage: 5,
  },
];

async function main() {
  console.log("🌱 Seeding pricing config...");

  // Deactivate ALL existing active rates first (fresh start)
  await prisma.pricingConfig.updateMany({
    where: { isActive: true },
    data: { isActive: false },
  });

  for (const rate of DEFAULT_RATES) {
    await prisma.pricingConfig.create({ data: rate });
    const eff = rate.ratePerGram * rate.purityFactor + rate.jewellerMargin;
    console.log(
      `   ✅ ${rate.metalType} ${rate.purity} — ₹${rate.ratePerGram}/g × ${rate.purityFactor} + ₹${rate.jewellerMargin} = ₹${eff.toFixed(2)}/g`,
    );
  }

  console.log("");
  console.log("✨ Done! Effective rates (per gram, after purity + margin):");
  for (const r of DEFAULT_RATES) {
    const eff = r.ratePerGram * r.purityFactor + r.jewellerMargin;
    console.log(`   ${r.metalType} ${r.purity}: ₹${eff.toFixed(2)}/g`);
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
