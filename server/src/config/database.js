import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === "development"
      ? ["query", "warn", "error"]
      : ["error"],
});

export const testDatabaseConnection = async () => {
  try {
    await prisma.$connect();
    console.log("✅ Database connection successful!");

    const userCount = await prisma.user.count();
    console.log(`📊 Total users: ${userCount}`);

    const productCount = await prisma.product.count();
    console.log(`📊 Total products: ${productCount}`);

    return true;
  } catch (error) {
    console.error("❌ Database connection failed:", error.message);
    return false;
  }
};

export default prisma;
