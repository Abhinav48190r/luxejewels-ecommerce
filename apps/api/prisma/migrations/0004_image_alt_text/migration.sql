-- Every gallery image needs alt text (D-1.24).
-- Images saved before the rule get their product or set name.
UPDATE "ProductImage" AS i SET "altText" = p."name"
FROM "Product" AS p
WHERE p."id" = i."productId" AND (i."altText" IS NULL OR btrim(i."altText") = '');

UPDATE "KitImage" AS i SET "altText" = k."name"
FROM "ProductKit" AS k
WHERE k."id" = i."kitId" AND (i."altText" IS NULL OR btrim(i."altText") = '');

-- AlterTable
ALTER TABLE "ProductImage" ALTER COLUMN "altText" SET NOT NULL;

-- AlterTable
ALTER TABLE "KitImage" ALTER COLUMN "altText" SET NOT NULL;
