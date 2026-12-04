DROP INDEX "uploads_cleanup_idx";--> statement-breakpoint
ALTER TABLE "uploads" ADD COLUMN "storage_namespace" text;--> statement-breakpoint
CREATE INDEX "uploads_target_cleanup_idx" ON "uploads" USING btree ("storage_namespace","cleanup_after","id");