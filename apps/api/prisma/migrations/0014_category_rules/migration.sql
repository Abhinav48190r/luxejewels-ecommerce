-- A store category can list products by a rule (for / occasion) instead of by jewellery type.
ALTER TABLE "Category" ADD COLUMN "gender" TEXT;
ALTER TABLE "Category" ADD COLUMN "occasion" TEXT;
