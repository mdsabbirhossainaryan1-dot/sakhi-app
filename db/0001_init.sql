-- Shakhi D1 initial database schema.
-- D1 uses SQLite SQL, so this file is SQLite style, not PostgreSQL.

PRAGMA foreign_keys = ON;

-- Users table keeps only two fixed accounts: Husband and Wife.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('husband','wife')),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Sessions table stores login tokens for 30 days.
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Tasks table stores every private/public task.
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  creator_id TEXT NOT NULL,
  assigned_to TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL CHECK (visibility IN ('private','public')) DEFAULT 'private',
  status TEXT NOT NULL CHECK (status IN ('pending','completion_requested','completed','cancelled')) DEFAULT 'pending',
  cancelled_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  cancelled_at TEXT,
  FOREIGN KEY (creator_id) REFERENCES users(id),
  FOREIGN KEY (assigned_to) REFERENCES users(id),
  FOREIGN KEY (cancelled_by) REFERENCES users(id)
);

-- Task image table stores R2 public file URL for task image.
CREATE TABLE IF NOT EXISTS task_images (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (task_id) REFERENCES tasks(id)
);

-- Chat message table stores live-polling chat history.
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sender_id) REFERENCES users(id)
);

-- Notifications table stores task complete request notification.
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  task_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_hidden INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (task_id) REFERENCES tasks(id)
);

-- Profiles table stores CV-type personal information.
CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  date_of_birth TEXT NOT NULL DEFAULT '',
  education TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '',
  work_experience TEXT NOT NULL DEFAULT '',
  emergency_contact TEXT NOT NULL DEFAULT '',
  blood_group TEXT NOT NULL DEFAULT '',
  medical_note TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Profile files table stores medical report/CV file metadata.
CREATE TABLE IF NOT EXISTS profile_files (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'medical',
  file_url TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes keep dashboard count/filter query fast.
CREATE INDEX IF NOT EXISTS idx_tasks_creator ON tasks(creator_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_visibility ON tasks(visibility);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_hidden);
CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages(created_at);

-- Seed fixed husband account.
INSERT OR IGNORE INTO users (id, email, name, role, password_hash)
VALUES ('u_husband', 'Sabbir@sabbirsuraiya.xyz', 'Sabbir', 'husband', '21a0211ad1cd4ad9dba23f725a7ed2f99e22d0db16684a3c3440cbfbff89de04');

-- Seed fixed wife account.
INSERT OR IGNORE INTO users (id, email, name, role, password_hash)
VALUES ('u_wife', 'Suraiya@sabbirsuraiya.xyz', 'Suraiya', 'wife', '21a0211ad1cd4ad9dba23f725a7ed2f99e22d0db16684a3c3440cbfbff89de04');

-- Seed husband profile.
INSERT OR IGNORE INTO profiles (user_id, full_name)
VALUES ('u_husband', 'Sabbir');

-- Seed wife profile.
INSERT OR IGNORE INTO profiles (user_id, full_name)
VALUES ('u_wife', 'Suraiya');
