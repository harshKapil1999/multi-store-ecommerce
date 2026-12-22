DROP INDEX IF EXISTS "store_one_per_owner";--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "store_owner_idx" ON "store" USING btree ("owner");
