CREATE TABLE preview_messaging_access (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE
);
