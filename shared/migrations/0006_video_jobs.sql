CREATE TABLE "video_jobs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"request_id" text NOT NULL,
	"fingerprint" text NOT NULL,
	"provider" text NOT NULL,
	"status" text NOT NULL,
	"key_revision" uuid NOT NULL,
	"prompt" text NOT NULL,
	"model" text NOT NULL,
	"settings" jsonb NOT NULL,
	"provider_job_id" text,
	"rejection" text,
	"created_at" timestamp with time zone NOT NULL,
	"submitted_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	CONSTRAINT "video_jobs_user_request_unique" UNIQUE("user_id","request_id"),
	CONSTRAINT "video_jobs_status_known" CHECK ("video_jobs"."status" in ('reserved', 'submitted', 'submit_unknown', 'rejected', 'completed')),
	CONSTRAINT "video_jobs_provider_known" CHECK ("video_jobs"."provider" in ('fake', 'openrouter')),
	CONSTRAINT "video_jobs_fingerprint_hex" CHECK ("video_jobs"."fingerprint" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "video_jobs_accepted_has_provider_job" CHECK (("video_jobs"."status" in ('submitted', 'completed')) = ("video_jobs"."provider_job_id" is not null)),
	CONSTRAINT "video_jobs_accepted_has_submitted_at" CHECK (("video_jobs"."status" in ('submitted', 'completed')) = ("video_jobs"."submitted_at" is not null)),
	CONSTRAINT "video_jobs_rejected_has_rejection" CHECK (("video_jobs"."status" = 'rejected') = ("video_jobs"."rejection" is not null)),
	CONSTRAINT "video_jobs_rejection_known" CHECK ("video_jobs"."rejection" is null or "video_jobs"."rejection" in ('input_unavailable', 'key_changed', 'interrupted') or "video_jobs"."rejection" ~ '^4[0-9]{2}$'),
	CONSTRAINT "video_jobs_finished_has_time" CHECK (("video_jobs"."status" in ('completed', 'rejected')) = ("video_jobs"."finished_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "video_jobs" ADD CONSTRAINT "video_jobs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "video_jobs_status_idx" ON "video_jobs" USING btree ("status");