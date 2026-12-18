-- Paid orders that were cancelled before this release are waiting for their refund.
-- (A separate migration: a new enum value can't be used in the transaction that adds it.)
UPDATE "Order" SET "paymentStatus" = 'REFUND_PENDING' WHERE "status" = 'CANCELLED' AND "paymentStatus" = 'PAID';
UPDATE "Payment" p SET "status" = 'REFUND_PENDING'
FROM "Order" o WHERE o."id" = p."orderId" AND o."paymentStatus" = 'REFUND_PENDING' AND p."status" = 'PAID';
