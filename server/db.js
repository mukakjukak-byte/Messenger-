// База данных Н-Мс (встроенный SQLite из Node.js)
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'nms.db'));

// Миграции: публичный ID пользователя и заявки в друзья
function CREATE_EXTRA() {
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('public_id')) db.exec('ALTER TABLE users ADD COLUMN public_id TEXT');
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_public_id ON users(public_id);
  CREATE TABLE IF NOT EXISTS friend_requests (
    from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (from_id, to_id)
  );`);
  const mcols = db.prepare('PRAGMA table_info(messages)').all().map((c) => c.name);
  if (!mcols.includes('effect')) db.exec('ALTER TABLE messages ADD COLUMN effect TEXT');
  db.exec(`CREATE TABLE IF NOT EXISTS push_subs (
    endpoint TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  // v6: опросы, исчезающие сообщения, статусы, опыт, истории, звонки
  const addCol = (table, col, def) => {
    const have = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!have.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  addCol('messages', 'meta', 'TEXT');
  addCol('messages', 'expires_at', 'INTEGER');
  addCol('chats', 'ttl', 'INTEGER DEFAULT 0');
  addCol('users', 'status_emoji', 'TEXT');
  addCol('users', 'status_text', 'TEXT');
  addCol('users', 'xp', 'INTEGER DEFAULT 0');
  db.exec(`CREATE INDEX IF NOT EXISTS idx_messages_expires ON messages(expires_at) WHERE expires_at IS NOT NULL;
  CREATE TABLE IF NOT EXISTS poll_votes (
    message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    option INTEGER NOT NULL,
    PRIMARY KEY (message_id, user_id, option)
  );
  CREATE TABLE IF NOT EXISTS stories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    file_url TEXT,
    text TEXT DEFAULT '',
    color INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS story_views (
    story_id INTEGER NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji TEXT,
    at INTEGER NOT NULL,
    PRIMARY KEY (story_id, user_id)
  );
  CREATE TABLE IF NOT EXISTS achievements (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    at INTEGER NOT NULL,
    PRIMARY KEY (user_id, code)
  );`);
  for (const u of db.prepare('SELECT id FROM users WHERE public_id IS NULL').all()) {
    db.prepare('UPDATE users SET public_id = ? WHERE id = ?').run(newPublicId(), u.id);
  }
}
// ID вида 482190 — 6 цифр, уникальный
function newPublicId() {
  for (;;) {
    const id = String(require('crypto').randomInt(100000, 1000000));
    if (!db.prepare('SELECT 1 FROM users WHERE public_id = ?').get(id)) return id;
  }
}
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  username TEXT UNIQUE COLLATE NOCASE,
  bio TEXT DEFAULT '',
  avatar TEXT,
  color INTEGER DEFAULT 0,
  verified INTEGER DEFAULT 0,
  last_seen INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS email_codes (
  email TEXT NOT NULL COLLATE NOCASE,
  purpose TEXT NOT NULL,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  attempts INTEGER DEFAULT 0,
  PRIMARY KEY (email, purpose)
);

CREATE TABLE IF NOT EXISTS chats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,            -- private | group | channel | saved
  title TEXT,
  description TEXT DEFAULT '',
  avatar TEXT,
  color INTEGER DEFAULT 0,
  created_by INTEGER REFERENCES users(id),
  private_key TEXT UNIQUE,       -- "minId:maxId" для личных чатов
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_members (
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',    -- owner | admin | member
  last_read_id INTEGER DEFAULT 0,
  pinned INTEGER DEFAULT 0,
  muted INTEGER DEFAULT 0,
  archived INTEGER DEFAULT 0,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  type TEXT NOT NULL DEFAULT 'text', -- text | image | video | file | voice | sticker | system
  text TEXT DEFAULT '',
  file_url TEXT,
  file_name TEXT,
  file_size INTEGER,
  duration REAL,
  reply_to INTEGER,
  forwarded_from TEXT,
  edited_at INTEGER,
  deleted INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, id);

CREATE TABLE IF NOT EXISTS reactions (
  message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL,
  PRIMARY KEY (message_id, user_id)
);

CREATE TABLE IF NOT EXISTS pinned_messages (
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  PRIMARY KEY (chat_id, message_id)
);

CREATE TABLE IF NOT EXISTS contacts (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, contact_id)
);

CREATE TABLE IF NOT EXISTS blocks (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, blocked_id)
);
`);

CREATE_EXTRA();

// Кэш подготовленных запросов
const cache = new Map();
function q(sql) {
  let st = cache.get(sql);
  if (!st) { st = db.prepare(sql); cache.set(sql, st); }
  return st;
}
const get = (sql, ...a) => q(sql).get(...a);
const all = (sql, ...a) => q(sql).all(...a);
const persist = require('./persist');
const run = (sql, ...a) => { const r = q(sql).run(...a); persist.markDirty(); return r; };

function tx(fn) {
  persist.markDirty();
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

persist.attach(db, DATA_DIR);

module.exports = { db, get, all, run, tx, DATA_DIR, newPublicId };
