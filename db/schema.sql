-- CloudWise PostgreSQL schema
-- Applied automatically on first API use, by scripts/db-init.js,
-- and by docker-compose (mounted into /docker-entrypoint-initdb.d).

CREATE TABLE IF NOT EXISTS scenarios (
  id           TEXT PRIMARY KEY,
  name         TEXT        NOT NULL,
  description  TEXT        NOT NULL DEFAULT '',
  share_id     TEXT        NOT NULL UNIQUE,
  data         JSONB       NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scenarios_updated_at ON scenarios (updated_at DESC);
