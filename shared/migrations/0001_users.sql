CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"token_hash" text,
	"token_hint" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"token_issued_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "users_label_unique" UNIQUE("label"),
	CONSTRAINT "users_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "users_active_has_token" CHECK (("users"."status" = 'active') = ("users"."token_hash" is not null))
);
--> statement-breakpoint
-- Fixture jobs written before accounts existed have no owner and cannot be attributed.
-- They are synthetic transport records, so they are discarded.
DELETE FROM "fixture_jobs";--> statement-breakpoint
ALTER TABLE "fixture_jobs" DROP CONSTRAINT "fixture_jobs_pkey";--> statement-breakpoint
ALTER TABLE "fixture_jobs" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "fixture_jobs" ADD CONSTRAINT "fixture_jobs_user_id_request_id_pk" PRIMARY KEY("user_id","request_id");--> statement-breakpoint
ALTER TABLE "fixture_jobs" ADD CONSTRAINT "fixture_jobs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
