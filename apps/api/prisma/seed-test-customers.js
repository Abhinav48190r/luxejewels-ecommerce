// apps/api/prisma/seed-test-customers.js
// Run: node prisma/seed-test-customers.js

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Test customers to create
const TEST_CUSTOMERS = [
  {
    name: "Test Customer 1",
    email: "test1@example.com",
    password: "Test1234",
    phone: "+91 90000 00001",
    address: {
      fullName: "Test Customer 1",
      phone: "+91 90000 00001",
      addressLine1: "101, Test Apartments",
      addressLine2: "MG Road",
      city: "Bangalore",
      state: "Karnataka",
      postalCode: "560001",
      country: "India",
      isDefault: true,
    },
  },
  {
    name: "Test Customer 2",
    email: "test2@example.com",
    password: "Test1234",
    phone: "+91 90000 00002",
    address: {
      fullName: "Test Customer 2",
      phone: "+91 90000 00002",
      addressLine1: "202, Sample Residency",
      addressLine2: "Brigade Road",
      city: "Mumbai",
      state: "Maharashtra",
      postalCode: "400001",
      country: "India",
      isDefault: true,
    },
  },
  {
    name: "Test Customer 3",
    email: "test3@example.com",
    password: "Test1234",
    phone: "+91 90000 00003",
    address: {
      fullName: "Test Customer 3",
      phone: "+91 90000 00003",
      addressLine1: "303, Demo Towers",
      addressLine2: "Park Street",
      city: "Delhi",
      state: "Delhi",
      postalCode: "110001",
      country: "India",
      isDefault: true,
    },
  },
  {
    name: "Demo User",
    email: "demo@example.com",
    password: "Demo1234",
    phone: "+91 90000 00004",
    address: {
      fullName: "Demo User",
      phone: "+91 90000 00004",
      addressLine1: "404, Demo Lane",
      addressLine2: "Anna Salai",
      city: "Chennai",
      state: "Tamil Nadu",
      postalCode: "600001",
      country: "India",
      isDefault: true,
    },
  },
];

async function main() {
  console.log("🌱 Seeding test customers...\n");

  // 1. Ensure all inventory has stock
  const inventoryResult = await prisma.inventory.updateMany({
    data: { stockQuantity: 500 },
  });
  console.log(
    `✅ Inventory bumped: ${inventoryResult.count} variants set to 500\n`,
  );

  // 2. Get first product + variant (to pre-add to cart)
  const product = await prisma.product.findFirst({
    where: { isActive: true },
    include: {
      variants: {
        where: { isActive: true },
        take: 1,
      },
    },
  });

  if (!product) {
    console.log("⚠️  No product found. Skipping cart seeding.");
  }

  // 3. Create each customer
  for (const c of TEST_CUSTOMERS) {
    const hashedPassword = await bcrypt.hash(c.password, 10);

    // Upsert user
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {
        name: c.name,
        password: hashedPassword,
        phone: c.phone,
        isActive: true,
      },
      create: {
        name: c.name,
        email: c.email,
        password: hashedPassword,
        phone: c.phone,
        role: "CUSTOMER",
        isActive: true,
      },
    });

    // Delete existing addresses for this user
    await prisma.address.deleteMany({ where: { userId: user.id } });

    // Create fresh address
    await prisma.address.create({
      data: {
        userId: user.id,
        ...c.address,
      },
    });

    // Clear existing cart
    await prisma.cartItem.deleteMany({ where: { userId: user.id } });

    // Add 1 item to cart
    if (product && product.variants[0]) {
      await prisma.cartItem.create({
        data: {
          userId: user.id,
          productId: product.id,
          variantId: product.variants[0].id,
          quantity: 1,
        },
      });
    }

    console.log(`✅ ${c.email}`);
    console.log(`   Password: ${c.password}`);
    console.log(`   Address: ${c.address.city}, ${c.address.state}`);
    console.log(`   Cart: ${product ? product.name : "empty"}\n`);
  }

  console.log("════════════════════════════════════════");
  console.log("🎉 Test customers ready!\n");
  console.log("Login credentials:");
  TEST_CUSTOMERS.forEach((c) => {
    console.log(`   ${c.email} / ${c.password}`);
  });
  console.log("\n🔑 Existing accounts:");
  console.log("   admin@luxejewels.com    / admin123");
  console.log("   customer@example.com    / customer123");
  console.log("════════════════════════════════════════");
}

main()
  .catch((e) => {
    console.error("❌ Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
