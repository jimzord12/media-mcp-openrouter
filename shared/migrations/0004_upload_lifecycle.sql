CREATE TABLE "upload_grants" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"mcp_token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "uploads" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"object_key" text NOT NULL,
	"version_id" text,
	"role" text NOT NULL,
	"content_type" text NOT NULL,
	"byte_length" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"expires_at" timestamp with time zone,
	"claim_id" text,
	"consumed_at" timestamp with time zone,
	"cleanup_after" timestamp with time zone,
	CONSTRAINT "uploads_object_key_unique" UNIQUE("object_key"),
	CONSTRAINT "uploads_positive_size" CHECK ("uploads"."byte_length" > 0 and "uploads"."width" > 0 and "uploads"."height" > 0),
	CONSTRAINT "uploads_version_has_expiration" CHECK (("uploads"."version_id" is null) = ("uploads"."expires_at" is null)),
	CONSTRAINT "uploads_consumed_requires_claim" CHECK ("uploads"."consumed_at" is null or "uploads"."claim_id" is not null),
	CONSTRAINT "uploads_cleanup_only_when_unclaimed_or_consumed" CHECK (("uploads"."cleanup_after" is not null) = ("uploads"."claim_id" is null or "uploads"."consumed_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "upload_grants" ADD CONSTRAINT "upload_grants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "upload_grants_expiry_idx" ON "upload_grants" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "upload_grants_user_id_idx" ON "upload_grants" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "uploads_cleanup_idx" ON "uploads" USING btree ("cleanup_after","id");--> statement-breakpoint
CREATE INDEX "uploads_user_id_idx" ON "uploads" USING btree ("user_id");