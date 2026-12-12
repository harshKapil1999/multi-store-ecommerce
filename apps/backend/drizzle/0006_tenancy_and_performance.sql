ALTER TABLE "product_variant" ADD COLUMN IF NOT EXISTS "storeId" text;--> statement-breakpoint
UPDATE "product_variant" pv SET "storeId" = p."storeId" FROM "product" p WHERE pv."productId" = p."_id" AND pv."storeId" IS NULL;--> statement-breakpoint
ALTER TABLE "product_variant" ALTER COLUMN "storeId" SET NOT NULL;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_variant_storeId_store__id_fk'
  ) THEN
    ALTER TABLE "product_variant" ADD CONSTRAINT "product_variant_storeId_store__id_fk" FOREIGN KEY ("storeId") REFERENCES "public"."store"("_id") ON DELETE no action ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DROP INDEX IF EXISTS "product_variant_idx_1";--> statement-breakpoint
DROP INDEX IF EXISTS "product_variant_idx_2";--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "product_variant_store_sku_idx" ON "product_variant" USING btree ("storeId","sku");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "product_variant_product_active_idx" ON "product_variant" USING btree ("productId","isActive");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_search_idx" ON "store" USING gin (to_tsvector('simple', coalesce("name", '') || ' ' || coalesce("description", '')));--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_store_created_desc_idx" ON "order" USING btree ("storeId","createdAt" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_store_status_created_idx" ON "order" USING btree ("storeId","status","createdAt" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_store_inventory_status_idx" ON "order" USING btree ("storeId","inventoryStatus");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "order_store_customer_email_idx" ON "order" USING btree ("storeId", lower("customer"->>'email'));--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transaction_store_created_idx" ON "transaction" USING btree ("storeId","createdAt" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "transaction_store_status_created_idx" ON "transaction" USING btree ("storeId","status","createdAt" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "category_store_active_order_idx" ON "category" USING btree ("storeId","isActive","order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "newsletter_store_created_idx" ON "newsletter_subscriber" USING btree ("storeId","createdAt" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "page_store_published_home_idx" ON "page" USING btree ("storeId","isPublished","isHomePage","createdAt" DESC NULLS LAST);
