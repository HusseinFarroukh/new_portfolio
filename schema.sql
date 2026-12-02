CREATE TABLE IF NOT EXISTS images (
  id         SERIAL PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('project', 'certification')),
  name       TEXT NOT NULL,
  mime_type  TEXT NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS images_kind_created ON images (kind, created_at DESC);
