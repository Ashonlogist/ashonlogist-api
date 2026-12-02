-- 0001_init.sql — API keys and per-key daily usage.
-- Keys are stored only as SHA-256 hashes; the plaintext is returned once at creation.

CREATE TABLE IF NOT EXISTS api_keys (
  id            TEXT    PRIMARY KEY,
  name          TEXT    NOT NULL,
  key_hash      TEXT    NOT NULL UNIQUE,
  prefix        TEXT    NOT NULL,
  daily_limit   INTEGER NOT NULL DEFAULT 1000,
  active        INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL,
  last_used_at  TEXT
);

CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys (key_hash);

CREATE TABLE IF NOT EXISTS api_key_usage (
  key_id  TEXT    NOT NULL,
  day     TEXT    NOT NULL,
  hits    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key_id, day),
  FOREIGN KEY (key_id) REFERENCES api_keys (id)
);

CREATE INDEX IF NOT EXISTS idx_api_key_usage_day ON api_key_usage (day);
