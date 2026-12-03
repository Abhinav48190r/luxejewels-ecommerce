import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ where: { role: "CUSTOMER" } });
  console.log("Customers:", users.length);

  const product = await prisma.product.findFirst({
    include: { variants: { where: { isActive: true }, take: 1 } },
  });

  if (!product || !product.variants[0]) {
    console.log("❌ No product/variant found");
    return;
  }

  await prisma.inventory.updateMany({ data: { stockQuantity: 500 } });
  console.log("✅ Inventory set to 500");

  for (const user of users) {
    // Address
    const addrCount = await prisma.address.count({
      where: { userId: user.id },
    });
    if (addrCount === 0) {
      await prisma.address.create({
        data: {
          userId: user.id,
          fullName: user.name,
          phone: user.phone || "+91 98765 43210",
          addressLine1: "123 Default Street",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400001",
          country: "India",
          isDefault: true,
        },
      });
      console.log("  ✅ Address added for", user.email);
    }

    // Cart
    const cartCount = await prisma.cartItem.count({
      where: { userId: user.id },
    });
    if (cartCount === 0) {
      await prisma.cartItem.create({
        data: {
          userId: user.id,
          productId: product.id,
          variantId: product.variants[0].id,
          quantity: 1,
        },
      });
      console.log("  ✅ Cart item added for", user.email);
    } else {
      console.log("  ℹ️  Already has cart for", user.email);
    }
  }

  console.log("\n🎉 Done! All customers ready for checkout.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
