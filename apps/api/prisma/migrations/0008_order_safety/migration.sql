-- CreateEnum
CREATE TYPE "StockMoveReason" AS ENUM ('ORDER', 'CANCEL', 'ADJUST', 'IMPORT');

-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN     "perUserLimit" INTEGER;

-- CreateTable
CREATE TABLE "StockMove" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "orderId" TEXT,
    "quantity" INTEGER NOT NULL,
    "reason" "StockMoveReason" NOT NULL,
    "madeToOrder" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockMove_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StockMove_variantId_createdAt_idx" ON "StockMove"("variantId", "createdAt");

-- CreateIndex
CREATE INDEX "StockMove_orderId_idx" ON "StockMove"("orderId");

