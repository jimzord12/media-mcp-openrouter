CREATE TABLE fixture_jobs (
  request_id TEXT PRIMARY KEY NOT NULL,
  prompt TEXT NOT NULL,
  representation TEXT NOT NULL,
  image_sha256 TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
