-- Phase 2: category templates and a clearer name for the main variant option.
ALTER TABLE "categories" ADD COLUMN "template" TEXT;
ALTER TABLE "product_variants" RENAME COLUMN "size" TO "option_value";
