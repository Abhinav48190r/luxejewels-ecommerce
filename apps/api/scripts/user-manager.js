// apps/api/scripts/user-manager.js
// Usage:
//   node scripts/user-manager.js list
//   node scripts/user-manager.js activate <email>
//   node scripts/user-manager.js deactivate <email>
//   node scripts/user-manager.js reset-cart <email>
//   node scripts/user-manager.js add-stock
//   node scripts/user-manager.js activate-all

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const cmd = process.argv[2];
const arg = process.argv[3];

async function main() {
  switch (cmd) {
    case "list": {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          _count: { select: { addresses: true, cart: true, orders: true } },
        },
        orderBy: { email: "asc" },
      });
      console.log("\n📋 Users:\n");
      users.forEach((u) => {
        console.log(`${u.isActive ? "✅" : "❌"} ${u.email}`);
        console.log(`   Name: ${u.name} | Role: ${u.role}`);
        console.log(
          `   Addresses: ${u._count.addresses} | Cart: ${u._count.cart} | Orders: ${u._count.orders}`,
        );
        console.log("");
      });
      break;
    }

    case "activate": {
      if (!arg) return console.log("❌ Missing email");
      const r = await prisma.user.update({
        where: { email: arg },
        data: { isActive: true },
      });
      console.log(`✅ Activated: ${r.email}`);
      break;
    }

    case "deactivate": {
      if (!arg) return console.log("❌ Missing email");
      const r = await prisma.user.update({
        where: { email: arg },
        data: { isActive: false },
      });
      console.log(`❌ Deactivated: ${r.email}`);
      break;
    }

    case "activate-all": {
      const r = await prisma.user.updateMany({
        data: { isActive: true },
      });
      console.log(`✅ Activated ${r.count} users`);
      break;
    }

    case "reset-cart": {
      if (!arg) return console.log("❌ Missing email");
      const user = await prisma.user.findUnique({ where: { email: arg } });
      if (!user) return console.log("❌ User not found");

      const r = await prisma.cartItem.deleteMany({
        where: { userId: user.id },
      });
      console.log(`🗑️  Cleared ${r.count} cart items for ${arg}`);
      break;
    }

    case "add-stock": {
      const r = await prisma.inventory.updateMany({
        data: { stockQuantity: 500 },
      });
      console.log(`✅ Set stock = 500 for ${r.count} variants`);
      break;
    }

    case "clear-orders": {
      if (!arg) return console.log("❌ Missing email");
      const user = await prisma.user.findUnique({ where: { email: arg } });
      if (!user) return console.log("❌ User not found");

      const r = await prisma.order.deleteMany({ where: { userId: user.id } });
      console.log(`🗑️  Deleted ${r.count} orders for ${arg}`);
      break;
    }

    default:
      console.log(`
📖 User Manager

Commands:
  node scripts/user-manager.js list                    List all users
  node scripts/user-manager.js activate <email>        Activate a user
  node scripts/user-manager.js deactivate <email>      Deactivate a user
  node scripts/user-manager.js activate-all            Activate all users
  node scripts/user-manager.js reset-cart <email>      Clear user's cart
  node scripts/user-manager.js clear-orders <email>    Delete user's orders
  node scripts/user-manager.js add-stock               Reset all inventory to 500
      `);
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error("❌ Error:", e.message);
  process.exit(1);
});
