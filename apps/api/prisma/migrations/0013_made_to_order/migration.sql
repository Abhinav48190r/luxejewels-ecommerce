-- A variant with ready pieces that can also be made once they run out ("Both" in the product form).
-- Existing rows keep working as they did: real stock sells out, stock 9999 is made to order.
ALTER TABLE "ProductVariant" ADD COLUMN "madeToOrder" BOOLEAN NOT NULL DEFAULT false;
