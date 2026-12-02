CREATE TABLE "fixture_jobs" (
	"request_id" text PRIMARY KEY NOT NULL,
	"prompt" text NOT NULL,
	"representation" text NOT NULL,
	"image_sha256" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
