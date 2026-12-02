CREATE TABLE openrouter_keys (
  owner_id TEXT PRIMARY KEY NOT NULL,
  revision TEXT NOT NULL,
  ciphertext TEXT,
  iv TEXT,
  last_four TEXT
);
