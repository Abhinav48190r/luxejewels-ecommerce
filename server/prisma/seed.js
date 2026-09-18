// server/prisma/seed.js

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed process...");

  // ============================================
  // CREATE ADMIN USER
  // ============================================
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@luxejewels.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@luxejewels.com",
      password: adminPassword,
      phone: "+1234567890",
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log("✅ Admin user created:", admin.email);

  // ============================================
  // CREATE CUSTOMER USER
  // ============================================
  const customerPassword = await bcrypt.hash("customer123", 10);
  const customer = await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: {},
    create: {
      name: "John Doe",
      email: "customer@example.com",
      password: customerPassword,
      phone: "+9876543210",
      role: "CUSTOMER",
      isActive: true,
    },
  });
  console.log("✅ Customer user created:", customer.email);

  // Create address for customer
  await prisma.address.create({
    data: {
      userId: customer.id,
      fullName: "John Doe",
      phone: "+9876543210",
      addressLine1: "123 Luxury Avenue",
      addressLine2: "Suite 456",
      city: "New York",
      state: "NY",
      postalCode: "10001",
      country: "USA",
      isDefault: true,
    },
  });
  console.log("✅ Customer address created");

  // ============================================
  // CREATE CATEGORIES
  // ============================================
  const categories = [
    {
      name: "Rings",
      slug: "rings",
      description: "Discover our exquisite collection of rings",
    },
    {
      name: "Necklaces",
      slug: "necklaces",
      description: "Elegant necklaces for every occasion",
    },
    {
      name: "Earrings",
      slug: "earrings",
      description: "Beautiful earrings that sparkle",
    },
    {
      name: "Bracelets",
      slug: "bracelets",
      description: "Charming bracelets and bangles",
    },
    {
      name: "Pendants",
      slug: "pendants",
      description: "Stunning pendants with precious stones",
    },
    {
      name: "Engagement Rings",
      slug: "engagement-rings",
      description: "Perfect rings for your special moment",
    },
    {
      name: "Wedding Jewelry",
      slug: "wedding-jewelry",
      description: "Jewelry for your wedding day",
    },
    {
      name: "Men's Jewelry",
      slug: "mens-jewelry",
      description: "Jewelry for men",
    },
  ];

  const createdCategories = [];
  for (const category of categories) {
    const created = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {},
      create: category,
    });
    createdCategories.push(created);
  }
  console.log("✅ Categories created:", createdCategories.length);

  // ============================================
  // CREATE COLLECTIONS
  // ============================================
  const collections = [
    {
      name: "New Arrivals",
      slug: "new-arrivals",
      description: "Latest additions to our collection",
    },
    {
      name: "Best Sellers",
      slug: "best-sellers",
      description: "Our most popular pieces",
    },
    {
      name: "Wedding Collection",
      slug: "wedding-collection",
      description: "Jewelry for your wedding day",
    },
    {
      name: "Bridal Collection",
      slug: "bridal-collection",
      description: "Complete bridal jewelry sets",
    },
    {
      name: "Luxury Collection",
      slug: "luxury-collection",
      description: "Premium luxury jewelry",
    },
    {
      name: "Diamond Collection",
      slug: "diamond-collection",
      description: "Diamond jewelry pieces",
    },
    {
      name: "Everyday Jewelry",
      slug: "everyday-jewelry",
      description: "Jewelry for everyday wear",
    },
  ];

  const createdCollections = [];
  for (const collection of collections) {
    const created = await prisma.collection.upsert({
      where: { slug: collection.slug },
      update: {},
      create: collection,
    });
    createdCollections.push(created);
  }
  console.log("✅ Collections created:", createdCollections.length);

  // ============================================
  // CREATE PRODUCTS
  // ============================================
  const products = [
    {
      name: "Classic Diamond Ring",
      slug: "classic-diamond-ring",
      description:
        "A timeless classic featuring a brilliant-cut diamond set in 18K gold. This ring is perfect for engagements or as a statement piece.",
      shortDescription: "18K gold ring with brilliant-cut diamond",
      categoryId: createdCategories[0].id, // Rings
      brand: "LuxeJewels",
      material: "18K Gold",
      gender: "women",
      basePrice: 2500.0,
      compareAtPrice: 3000.0,
      discount: 16.67,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "Yellow Gold",
      stoneType: "Diamond",
      stoneShape: "Brilliant",
      stoneColor: "White",
      stoneClarity: "VS1",
      stoneCarat: 1.0,
      totalCaratWeight: 1.0,
      certification: "GIA",
      certificationNo: "GIA-123456789",
      dimensions: "5mm x 5mm",
      size: "6",
      weight: 3.2,
      variants: [
        {
          sku: "RNG-DIA-18K-6",
          price: 2500.0,
          compareAtPrice: 3000.0,
          stockQuantity: 5,
          size: "6",
        },
        {
          sku: "RNG-DIA-18K-7",
          price: 2600.0,
          compareAtPrice: 3100.0,
          stockQuantity: 3,
          size: "7",
        },
        {
          sku: "RNG-DIA-18K-8",
          price: 2700.0,
          compareAtPrice: 3200.0,
          stockQuantity: 4,
          size: "8",
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e",
          altText: "Classic Diamond Ring",
          isPrimary: true,
          sortOrder: 0,
        },
        {
          url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e",
          altText: "Classic Diamond Ring Side View",
          isPrimary: false,
          sortOrder: 1,
        },
      ],
      collections: ["new-arrivals", "best-sellers", "diamond-collection"],
    },
    {
      name: "Rose Gold Pearl Necklace",
      slug: "rose-gold-pearl-necklace",
      description:
        "An elegant necklace featuring lustrous pearls set in rose gold. The design is both modern and timeless, perfect for any occasion.",
      shortDescription: "Rose gold necklace with cultured pearls",
      categoryId: createdCategories[1].id, // Necklaces
      brand: "LuxeJewels",
      material: "Rose Gold",
      gender: "women",
      basePrice: 1800.0,
      compareAtPrice: 2200.0,
      discount: 18.18,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "Rose Gold",
      stoneType: "Pearl",
      stoneShape: "Round",
      stoneColor: "White",
      stoneClarity: "AAA",
      stoneCarat: null,
      totalCaratWeight: null,
      certification: "IGI",
      certificationNo: "IGI-987654321",
      dimensions: "18 inches length",
      size: '18"',
      weight: 12.5,
      variants: [
        {
          sku: "NKL-RG-PRL-18",
          price: 1800.0,
          compareAtPrice: 2200.0,
          stockQuantity: 8,
          size: '18"',
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f",
          altText: "Rose Gold Pearl Necklace",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["new-arrivals", "luxury-collection"],
    },
    {
      name: "Sapphire Drop Earrings",
      slug: "sapphire-drop-earrings",
      description:
        "Stunning sapphire drop earrings set in white gold. The deep blue sapphires are complemented by diamond accents for a truly royal look.",
      shortDescription: "White gold earrings with sapphires and diamonds",
      categoryId: createdCategories[2].id, // Earrings
      brand: "LuxeJewels",
      material: "White Gold",
      gender: "women",
      basePrice: 3200.0,
      compareAtPrice: 3800.0,
      discount: 15.79,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "White Gold",
      stoneType: "Sapphire",
      stoneShape: "Oval",
      stoneColor: "Blue",
      stoneClarity: "VVS",
      stoneCarat: 2.0,
      totalCaratWeight: 2.5,
      certification: "GIA",
      certificationNo: "GIA-456789123",
      dimensions: "15mm drop",
      size: "Drop",
      weight: 4.8,
      variants: [
        {
          sku: "EAR-WG-SAP",
          price: 3200.0,
          compareAtPrice: 3800.0,
          stockQuantity: 4,
          size: "Drop",
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1635767798638-3e25273a8236",
          altText: "Sapphire Drop Earrings",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["best-sellers", "luxury-collection"],
    },
    {
      name: "Gold Tennis Bracelet",
      slug: "gold-tennis-bracelet",
      description:
        "A classic tennis bracelet featuring round brilliant diamonds set in yellow gold. Timeless elegance for any wrist.",
      shortDescription: "18K yellow gold bracelet with diamonds",
      categoryId: createdCategories[3].id, // Bracelets
      brand: "LuxeJewels",
      material: "Yellow Gold",
      gender: "women",
      basePrice: 4500.0,
      compareAtPrice: 5200.0,
      discount: 13.46,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: false,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "Yellow Gold",
      stoneType: "Diamond",
      stoneShape: "Round",
      stoneColor: "White",
      stoneClarity: "VS2",
      stoneCarat: 3.0,
      totalCaratWeight: 3.0,
      certification: "GIA",
      certificationNo: "GIA-789123456",
      dimensions: "7 inches",
      size: '7"',
      weight: 8.5,
      variants: [
        {
          sku: "BRC-YG-DIA-7",
          price: 4500.0,
          compareAtPrice: 5200.0,
          stockQuantity: 2,
          size: '7"',
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a",
          altText: "Gold Tennis Bracelet",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["luxury-collection", "diamond-collection"],
    },
    {
      name: "Emerald Pendant",
      slug: "emerald-pendant",
      description:
        "A stunning emerald pendant set in white gold with diamond accents. The lush green emerald is the perfect centerpiece.",
      shortDescription: "White gold pendant with emerald and diamonds",
      categoryId: createdCategories[4].id, // Pendants
      brand: "LuxeJewels",
      material: "White Gold",
      gender: "women",
      basePrice: 2800.0,
      compareAtPrice: 3300.0,
      discount: 15.15,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "White Gold",
      stoneType: "Emerald",
      stoneShape: "Emerald Cut",
      stoneColor: "Green",
      stoneClarity: "VVS",
      stoneCarat: 1.5,
      totalCaratWeight: 1.75,
      certification: "IGI",
      certificationNo: "IGI-321654987",
      dimensions: "12mm x 10mm",
      size: "One Size",
      weight: 3.5,
      variants: [
        {
          sku: "PND-WG-EMR",
          price: 2800.0,
          compareAtPrice: 3300.0,
          stockQuantity: 6,
          size: "One Size",
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1599459183200-59c7687a0275",
          altText: "Emerald Pendant",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["new-arrivals", "luxury-collection"],
    },
    {
      name: "Platinum Engagement Ring",
      slug: "platinum-engagement-ring",
      description:
        "The perfect engagement ring featuring a brilliant-cut diamond set in platinum. A symbol of eternal love.",
      shortDescription: "Platinum engagement ring with brilliant-cut diamond",
      categoryId: createdCategories[5].id, // Engagement Rings
      brand: "LuxeJewels",
      material: "Platinum",
      gender: "women",
      basePrice: 6800.0,
      compareAtPrice: 7800.0,
      discount: 12.82,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      metalType: "Platinum",
      metalPurity: "950",
      metalColor: "White",
      stoneType: "Diamond",
      stoneShape: "Round Brilliant",
      stoneColor: "White",
      stoneClarity: "IF",
      stoneCarat: 2.0,
      totalCaratWeight: 2.0,
      certification: "GIA",
      certificationNo: "GIA-987123456",
      dimensions: "8mm x 8mm",
      size: "6.5",
      weight: 5.2,
      variants: [
        {
          sku: "RNG-PT-DIA-6",
          price: 6800.0,
          compareAtPrice: 7800.0,
          stockQuantity: 2,
          size: "6",
        },
        {
          sku: "RNG-PT-DIA-6.5",
          price: 7000.0,
          compareAtPrice: 8000.0,
          stockQuantity: 1,
          size: "6.5",
        },
        {
          sku: "RNG-PT-DIA-7",
          price: 7200.0,
          compareAtPrice: 8200.0,
          stockQuantity: 3,
          size: "7",
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e",
          altText: "Platinum Engagement Ring",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["best-sellers", "wedding-collection", "diamond-collection"],
    },
    {
      name: "Gold Wedding Band",
      slug: "gold-wedding-band",
      description:
        "A classic gold wedding band with a comfortable fit. Perfect for your wedding day and everyday wear.",
      shortDescription: "18K yellow gold wedding band",
      categoryId: createdCategories[6].id, // Wedding Jewelry
      brand: "LuxeJewels",
      material: "Yellow Gold",
      gender: "unisex",
      basePrice: 1200.0,
      compareAtPrice: 1500.0,
      discount: 20.0,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: false,
      metalType: "Gold",
      metalPurity: "18K",
      metalColor: "Yellow Gold",
      stoneType: null,
      stoneShape: null,
      stoneColor: null,
      stoneClarity: null,
      stoneCarat: null,
      totalCaratWeight: null,
      certification: null,
      certificationNo: null,
      dimensions: "3mm width",
      size: "Various",
      weight: 4.0,
      variants: [
        {
          sku: "WED-YG-6",
          price: 1200.0,
          compareAtPrice: 1500.0,
          stockQuantity: 10,
          size: "6",
        },
        {
          sku: "WED-YG-7",
          price: 1250.0,
          compareAtPrice: 1550.0,
          stockQuantity: 8,
          size: "7",
        },
        {
          sku: "WED-YG-8",
          price: 1300.0,
          compareAtPrice: 1600.0,
          stockQuantity: 6,
          size: "8",
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e",
          altText: "Gold Wedding Band",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["best-sellers", "wedding-collection"],
    },
    {
      name: "Men's Steel Bracelet",
      slug: "mens-steel-bracelet",
      description:
        "A bold stainless steel bracelet for the modern man. Waterproof and durable, perfect for everyday wear.",
      shortDescription: "Stainless steel bracelet for men",
      categoryId: createdCategories[7].id, // Men's Jewelry
      brand: "LuxeJewels",
      material: "Stainless Steel",
      gender: "men",
      basePrice: 350.0,
      compareAtPrice: 450.0,
      discount: 22.22,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      metalType: "Steel",
      metalPurity: "316L",
      metalColor: "Silver",
      stoneType: null,
      stoneShape: null,
      stoneColor: null,
      stoneClarity: null,
      stoneCarat: null,
      totalCaratWeight: null,
      certification: null,
      certificationNo: null,
      dimensions: "8 inches",
      size: '8"',
      weight: 25.0,
      variants: [
        {
          sku: "BRC-STL-M-8",
          price: 350.0,
          compareAtPrice: 450.0,
          stockQuantity: 15,
          size: '8"',
        },
      ],
      images: [
        {
          url: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a",
          altText: "Men's Steel Bracelet",
          isPrimary: true,
          sortOrder: 0,
        },
      ],
      collections: ["new-arrivals"],
    },
  ];

  for (const productData of products) {
    const {
      variants,
      images,
      collections: collectionSlugs,
      ...productFields
    } = productData;

    const product = await prisma.product.create({
      data: {
        ...productFields,
        variants: {
          create: variants.map((variant) => ({
            ...variant,
            inventory: {
              create: {
                stockQuantity: variant.stockQuantity,
                reservedQuantity: 0,
                soldQuantity: 0,
                lowStockThreshold: 5,
              },
            },
          })),
        },
        images: {
          create: images,
        },
        collections: {
          create: collectionSlugs.map((slug) => {
            const collection = createdCollections.find((c) => c.slug === slug);
            return {
              collection: {
                connect: { id: collection.id },
              },
            };
          }),
        },
      },
      include: {
        variants: true,
        images: true,
        collections: true,
      },
    });

    console.log(`✅ Product created: ${product.name}`);
  }

  // ============================================
  // CREATE COUPONS
  // ============================================
  const coupons = [
    {
      code: "WELCOME10",
      discountType: "PERCENTAGE",
      discountValue: 10.0,
      minimumOrderAmount: 500.0,
      maximumDiscount: 100.0,
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      usageLimit: 1000,
      usedCount: 0,
      isActive: true,
    },
    {
      code: "LUXE20",
      discountType: "PERCENTAGE",
      discountValue: 20.0,
      minimumOrderAmount: 2000.0,
      maximumDiscount: 500.0,
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
      usageLimit: 500,
      usedCount: 0,
      isActive: true,
    },
    {
      code: "FLAT100",
      discountType: "FIXED",
      discountValue: 100.0,
      minimumOrderAmount: 1000.0,
      maximumDiscount: null,
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
      usageLimit: 200,
      usedCount: 0,
      isActive: true,
    },
  ];

  for (const coupon of coupons) {
    await prisma.coupon.create({
      data: coupon,
    });
  }
  console.log("✅ Coupons created:", coupons.length);

  // ============================================
  // CREATE SAMPLE REVIEWS
  // ============================================
  const sampleReviews = [
    {
      userId: customer.id,
      productId: (
        await prisma.product.findFirst({
          where: { slug: "classic-diamond-ring" },
        })
      ).id,
      rating: 5,
      title: "Stunning ring!",
      comment:
        "Absolutely beautiful ring. The quality is exceptional and it looks even better in person.",
      verifiedPurchase: true,
    },
    {
      userId: customer.id,
      productId: (
        await prisma.product.findFirst({
          where: { slug: "rose-gold-pearl-necklace" },
        })
      ).id,
      rating: 4,
      title: "Elegant necklace",
      comment:
        "Very elegant necklace, perfect for special occasions. The pearls are of great quality.",
      verifiedPurchase: true,
    },
    {
      userId: customer.id,
      productId: (
        await prisma.product.findFirst({
          where: { slug: "platinum-engagement-ring" },
        })
      ).id,
      rating: 5,
      title: "Perfect proposal",
      comment:
        "She said yes! The ring is absolutely perfect. Thank you LuxeJewels!",
      verifiedPurchase: true,
    },
  ];

  for (const review of sampleReviews) {
    await prisma.review.create({
      data: review,
    });
  }
  console.log("✅ Sample reviews created:", sampleReviews.length);

  console.log("✅ Seed process completed successfully!");
  console.log("");
  console.log("========================================");
  console.log("  ADMIN CREDENTIALS:");
  console.log("  Email: admin@luxejewels.com");
  console.log("  Password: admin123");
  console.log("");
  console.log("  CUSTOMER CREDENTIALS:");
  console.log("  Email: customer@example.com");
  console.log("  Password: customer123");
  console.log("========================================");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
