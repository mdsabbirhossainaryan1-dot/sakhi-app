-- Shakhi production polish migration.
-- Added dynamic profile items and private chat file support.

CREATE TABLE IF NOT EXISTS profile_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  item_type TEXT NOT NULL DEFAULT 'text',
  text_value TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  file_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_profile_items_user_created ON profile_items(user_id, created_at);

CREATE TABLE IF NOT EXISTS chat_files (
  message_id TEXT PRIMARY KEY,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT '',
  file_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (message_id) REFERENCES chat_messages(id)
);

CREATE INDEX IF NOT EXISTS idx_chat_files_message ON chat_files(message_id);
