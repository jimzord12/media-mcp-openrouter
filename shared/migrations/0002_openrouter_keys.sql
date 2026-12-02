CREATE TABLE "openrouter_keys" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"revision" uuid NOT NULL,
	"ciphertext" text,
	"iv" text,
	"last_four" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "openrouter_keys_all_or_none" CHECK (("openrouter_keys"."ciphertext" is null) = ("openrouter_keys"."iv" is null) and ("openrouter_keys"."iv" is null) = ("openrouter_keys"."last_four" is null))
);
--> statement-breakpoint
ALTER TABLE "openrouter_keys" ADD CONSTRAINT "openrouter_keys_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;