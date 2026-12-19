-- CreateTable
CREATE TABLE "OrderPan" (
    "orderId" TEXT NOT NULL,
    "encrypted" TEXT,
    "last4" TEXT,
    "name" TEXT,
    "form60" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderPan_pkey" PRIMARY KEY ("orderId")
);

