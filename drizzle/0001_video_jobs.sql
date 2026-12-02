CREATE TABLE video_jobs (
  owner_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  asset_key TEXT NOT NULL UNIQUE,
  fingerprint TEXT,
  prompt TEXT,
  settings TEXT,
  creator_client TEXT NOT NULL,
  backend TEXT NOT NULL,
  state TEXT NOT NULL,
  provider_id TEXT,
  image_format TEXT,
  image_sha256 TEXT,
  failure TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  lease_until INTEGER NOT NULL DEFAULT 0,
  reserved_bytes INTEGER NOT NULL DEFAULT 0,
  asset_bytes INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER,
  PRIMARY KEY (owner_id, request_id)
);
--> statement-breakpoint
CREATE INDEX video_jobs_history ON video_jobs(owner_id, created_at DESC, request_id DESC);
--> statement-breakpoint
CREATE TABLE video_charges (
  asset_key TEXT PRIMARY KEY NOT NULL,
  reserved_microusd INTEGER NOT NULL,
  charged_microusd INTEGER,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE media_usage (
  billing_month TEXT PRIMARY KEY NOT NULL,
  class_a INTEGER NOT NULL DEFAULT 0,
  class_b INTEGER NOT NULL DEFAULT 0
);
