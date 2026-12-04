CREATE TABLE IF NOT EXISTS community_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  version INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  state_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
  username TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  college TEXT,
  branch TEXT,
  year TEXT,
  headline TEXT,
  bio TEXT,
  avatar_url TEXT,
  data_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_username TEXT NOT NULL,
  type TEXT,
  title TEXT,
  area TEXT,
  body TEXT,
  created_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS room_messages (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  sender_username TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dm_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  sender_username TEXT NOT NULL,
  recipient_username TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS presence (
  username TEXT PRIMARY KEY,
  last_seen REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS traffic_reports (
  id TEXT PRIMARY KEY,
  corridor_id TEXT,
  corridor_name TEXT NOT NULL,
  report_type TEXT NOT NULL,
  note TEXT NOT NULL,
  reporter TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS env_reports (
  id TEXT PRIMARY KEY,
  ward_id INTEGER,
  ward_name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  note TEXT NOT NULL,
  tokens TEXT,
  helpful INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  query TEXT,
  response TEXT,
  helpful INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent TEXT NOT NULL,
  user_name TEXT,
  query TEXT NOT NULL,
  reply TEXT NOT NULL,
  model TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_locations (
  username TEXT PRIMARY KEY,
  area TEXT NOT NULL,
  grid_lat REAL NOT NULL,
  grid_lng REAL NOT NULL,
  accuracy_m REAL DEFAULT 0,
  source TEXT DEFAULT 'gps',
  updated_at REAL NOT NULL
);
