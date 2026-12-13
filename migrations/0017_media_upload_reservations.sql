CREATE TABLE IF NOT EXISTS media_upload_reservations (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_media_upload_reservations_owner
ON media_upload_reservations(owner_id);
