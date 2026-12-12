// Н-Мс — сервер мессенджера
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { get, all, run, tx, DATA_DIR, newPublicId } = require('./db');
const mail = require('./mail');
const persist = require('./persist');
const notify = require('./notify');
const EFFECTS = ['confetti', 'hearts', 'fireworks', 'snow', 'fire', 'balloons', 'stars'];
const assistant = require('./assistant');
const extras = require('./extras');

const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MAX_UPLOAD = 25 * 1024 * 1024;
const now = () => Date.now();

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 1e6 });

// CORS — нужен для Android-приложения (оно открывается с https://localhost)
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-File-Name');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '1mb' }));

// ───────────────────────── утилиты ─────────────────────────
function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}
function checkPassword(pw, stored) {
  const [salt, hash] = stored.split(':');
  const h = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(h, Buffer.from(hash, 'hex'));
}
const newToken = () => crypto.randomBytes(32).toString('hex');
const isEmail = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;
const clean = (s, max) => String(s ?? '').trim().slice(0, max);

const online = new Map(); // userId -> кол-во подключений

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, publicId: u.public_id, name: u.name, username: u.username, bio: u.bio || '',
    avatar: u.avatar, color: u.color,
    online: online.has(u.id) || u.id === assistant.BOT_ID(), lastSeen: u.last_seen,
    bot: u.id === assistant.BOT_ID() || undefined,
    statusEmoji: u.status_emoji || null, statusText: u.status_text || null,
    level: extras.level(u.xp).level, xp: u.xp || 0,
  };
}
const me = (u) => ({ ...publicUser(u), email: u.email });
const userById = (id) => get('SELECT * FROM users WHERE id = ?', id);

class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }
const fail = (s, m) => { throw new HttpError(s, m); };
const wrap = (fn) => async (req, res) => {
  try { const r = await fn(req, res); if (!res.headersSent) res.json(r ?? { ok: true }); }
  catch (e) {
    const known = e instanceof HttpError || (e.status && e.status < 600);
    if (!known) console.error(e);
    res.status(e.status || 500).json({ error: known ? e.message : 'Ошибка сервера' });
  }
};

function userFromToken(token) {
  if (!token) return null;
  const s = get('SELECT user_id FROM sessions WHERE token = ?', token);
  return s ? userById(s.user_id) : null;
}
function auth(req, _res, next) {
  const h = req.headers.authorization || '';
  const u = userFromToken(h.startsWith('Bearer ') ? h.slice(7) : req.query.token);
  if (!u) return _res.status(401).json({ error: 'Требуется вход' });
  req.user = u; next();
}

// простая защита от перебора
const hits = new Map();
function limit(key, max, windowMs) {
  const t = now(); const arr = (hits.get(key) || []).filter((x) => t - x < windowMs);
  arr.push(t); hits.set(key, arr);
  if (arr.length > max) fail(429, 'Слишком много попыток, подождите немного');
}

function isMember(chatId, userId) {
  return !!get('SELECT 1 FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, userId);
}
function memberIds(chatId) {
  return all('SELECT user_id FROM chat_members WHERE chat_id = ?', chatId).map((r) => r.user_id);
}

function messageView(m) {
  if (!m) return null;
  const reactions = all('SELECT emoji, user_id FROM reactions WHERE message_id = ?', m.id);
  let reply = null;
  if (m.reply_to) {
    const r = get('SELECT m.*, u.name AS author FROM messages m LEFT JOIN users u ON u.id = m.user_id WHERE m.id = ?', m.reply_to);
    if (r) reply = { id: r.id, author: r.author, type: r.type, text: r.deleted ? 'Сообщение удалено' : r.text, deleted: !!r.deleted };
  }
  return {
    id: m.id, chatId: m.chat_id, userId: m.user_id, type: m.type,
    text: m.deleted ? '' : m.text, fileUrl: m.deleted ? null : m.file_url,
    fileName: m.file_name, fileSize: m.file_size, duration: m.duration,
    replyTo: reply, forwardedFrom: m.forwarded_from,
    editedAt: m.edited_at, deleted: !!m.deleted, createdAt: m.created_at,
    effect: m.deleted ? null : (m.effect || null),
    meta: m.deleted || m.type === 'poll' ? null : extras.parseMeta(m),
    poll: m.type === 'poll' && !m.deleted ? extras.pollView(m) : undefined,
    expiresAt: m.expires_at || null,
    reactions,
  };
}

function chatView(chatId, userId) {
  const c = get('SELECT * FROM chats WHERE id = ?', chatId);
  if (!c) return null;
  const mem = get('SELECT * FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, userId);
  if (!mem) return null;
  const last = get('SELECT * FROM messages WHERE chat_id = ? ORDER BY id DESC LIMIT 1', chatId);
  const unread = get('SELECT COUNT(*) AS n FROM messages WHERE chat_id = ? AND id > ? AND user_id != ? AND type != \'system\'',
    chatId, mem.last_read_id, userId).n;
  // До какого сообщения прочитали другие (для галочек)
  const othersRead = get('SELECT MAX(last_read_id) AS r FROM chat_members WHERE chat_id = ? AND user_id != ?', chatId, userId).r || 0;
  const count = get('SELECT COUNT(*) AS n FROM chat_members WHERE chat_id = ?', chatId).n;
  const view = {
    id: c.id, type: c.type, title: c.title, description: c.description,
    avatar: c.avatar, color: c.color, createdBy: c.created_by, createdAt: c.created_at,
    role: mem.role, pinned: !!mem.pinned, muted: !!mem.muted, archived: !!mem.archived,
    lastReadId: mem.last_read_id, othersReadId: othersRead,
    unread, membersCount: count, ttl: c.ttl || 0,
    lastMessage: last ? messageView(last) : null,
  };
  if (last && last.user_id) view.lastMessage.authorName = get('SELECT name FROM users WHERE id = ?', last.user_id)?.name;
  if (c.type === 'private') {
    const peerId = all('SELECT user_id FROM chat_members WHERE chat_id = ?', chatId).map((r) => r.user_id).find((id) => id !== userId);
    const peer = userById(peerId);
    view.peer = publicUser(peer);
    view.blocked = !!get('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', userId, peerId);
  }
  const pin = get('SELECT message_id FROM pinned_messages WHERE chat_id = ? ORDER BY message_id DESC LIMIT 1', chatId);
  view.pinnedMessage = pin ? messageView(get('SELECT * FROM messages WHERE id = ?', pin.message_id)) : null;
  return view;
}

function emitChatUpdate(chatId) {
  for (const uid of memberIds(chatId)) io.to(`user:${uid}`).emit('chat:update', chatView(chatId, uid));
}

function createMessage(chatId, userId, data) {
  const type = data.type || 'text';
  const r = run(`INSERT INTO messages (chat_id, user_id, type, text, file_url, file_name, file_size, duration, reply_to, forwarded_from, effect, meta, expires_at, created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  chatId, userId, type, data.text || '', data.fileUrl || null, data.fileName || null,
  data.fileSize || null, data.duration || null, data.replyTo || null, data.forwardedFrom || null,
  EFFECTS.includes(data.effect) ? data.effect : null, data.meta ? JSON.stringify(data.meta) : null,
  extras.expiresFor(chatId, type), now());
  const id = Number(r.lastInsertRowid);
  if (userId) run('UPDATE chat_members SET last_read_id = ?, archived = 0 WHERE chat_id = ? AND user_id = ?', id, chatId, userId);
  const msg = messageView(get('SELECT * FROM messages WHERE id = ?', id));
  // разархивировать у всех и известить
  run('UPDATE chat_members SET archived = 0 WHERE chat_id = ? AND muted = 0', chatId);
  io.to(`chat:${chatId}`).emit('message:new', msg);
  emitChatUpdate(chatId);
  try { notify.onMessage(id, (uid) => online.has(uid)); } catch (e) { console.error('notify', e); }
  if (userId && userId !== assistant.BOT_ID()) setImmediate(() => { try { assistant.onMessage(msg); } catch (e) { console.error('assistant', e); } });
  try { extras.afterMessage(msg); } catch (e) { console.error('xp', e); }
  return msg;
}
const systemMessage = (chatId, text) => createMessage(chatId, null, { type: 'system', text });

function joinRoom(userId, chatId) {
  io.in(`user:${userId}`).socketsJoin(`chat:${chatId}`);
}

function ensureSavedChat(userId) {
  const c = get('SELECT c.id FROM chats c JOIN chat_members m ON m.chat_id = c.id WHERE c.type = \'saved\' AND m.user_id = ?', userId);
  if (c) return c.id;
  const r = run('INSERT INTO chats (type, title, created_by, created_at) VALUES (\'saved\', \'Избранное\', ?, ?)', userId, now());
  const id = Number(r.lastInsertRowid);
  run('INSERT INTO chat_members (chat_id, user_id, role, joined_at) VALUES (?,?,\'owner\',?)', id, userId, now());
  return id;
}

function issueSession(user) {
  const token = newToken();
  run('INSERT INTO sessions (token, user_id, created_at) VALUES (?,?,?)', token, user.id, now());
  ensureSavedChat(user.id);
  assistant.ensureBotChat(user.id);
  return { token, user: me(userById(user.id)) };
}

function makeCode(email, purpose) {
  const code = String(crypto.randomInt(100000, 1000000));
  run(`INSERT INTO email_codes (email, purpose, code, expires_at, attempts) VALUES (?,?,?,?,0)
       ON CONFLICT(email, purpose) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at, attempts = 0`,
  email, purpose, code, now() + 15 * 60 * 1000);
  return code;
}
function checkCode(email, purpose, code) {
  const row = get('SELECT * FROM email_codes WHERE email = ? AND purpose = ?', email, purpose);
  if (!row || row.expires_at < now()) fail(400, 'Код истёк, запросите новый');
  if (row.attempts >= 5) fail(429, 'Слишком много попыток, запросите новый код');
  if (row.code !== String(code).trim()) {
    run('UPDATE email_codes SET attempts = attempts + 1 WHERE email = ? AND purpose = ?', email, purpose);
    fail(400, 'Неверный код');
  }
  run('DELETE FROM email_codes WHERE email = ? AND purpose = ?', email, purpose);
}

// ───────────────────────── авторизация ─────────────────────────
app.get('/api/config', (_req, res) => res.json({ name: 'Н-Мс', emailVerification: mail.enabled }));

app.post('/api/auth/register', wrap(async (req) => {
  limit(`reg:${req.ip}`, 10, 10 * 60 * 1000);
  const email = clean(req.body.email, 254).toLowerCase();
  const password = String(req.body.password || '');
  const name = clean(req.body.name, 64);
  if (!isEmail(email)) fail(400, 'Введите корректную почту');
  if (password.length < 6) fail(400, 'Пароль — минимум 6 символов');
  if (!name) fail(400, 'Введите имя');
  const existing = get('SELECT * FROM users WHERE email = ?', email);
  if (existing && existing.verified) fail(409, 'Эта почта уже зарегистрирована');
  const color = crypto.randomInt(0, 8);
  if (existing) {
    run('UPDATE users SET password_hash = ?, name = ?, color = ? WHERE id = ?', hashPassword(password), name, color, existing.id);
  } else {
    run('INSERT INTO users (email, password_hash, name, color, verified, public_id, created_at) VALUES (?,?,?,?,?,?,?)',
      email, hashPassword(password), name, color, mail.enabled ? 0 : 1, newPublicId(), now());
  }
  if (mail.enabled) {
    await mail.sendCode(email, makeCode(email, 'verify'), 'verify');
    return { needVerify: true, email };
  }
  return issueSession(get('SELECT * FROM users WHERE email = ?', email));
}));

app.post('/api/auth/verify', wrap(async (req) => {
  const email = clean(req.body.email, 254).toLowerCase();
  limit(`verify:${email}`, 10, 10 * 60 * 1000);
  checkCode(email, 'verify', req.body.code);
  run('UPDATE users SET verified = 1 WHERE email = ?', email);
  return issueSession(get('SELECT * FROM users WHERE email = ?', email));
}));

app.post('/api/auth/resend', wrap(async (req) => {
  const email = clean(req.body.email, 254).toLowerCase();
  limit(`resend:${email}`, 3, 10 * 60 * 1000);
  const purpose = req.body.purpose === 'reset' ? 'reset' : 'verify';
  if (!mail.enabled) fail(400, 'Отправка писем не настроена на сервере');
  if (get('SELECT 1 FROM users WHERE email = ?', email)) await mail.sendCode(email, makeCode(email, purpose), purpose);
  return { ok: true };
}));

app.post('/api/auth/login', wrap(async (req) => {
  limit(`login:${req.ip}`, 20, 10 * 60 * 1000);
  const email = clean(req.body.email, 254).toLowerCase();
  const u = get('SELECT * FROM users WHERE email = ?', email);
  if (!u || !checkPassword(String(req.body.password || ''), u.password_hash)) fail(401, 'Неверная почта или пароль');
  if (!u.verified) {
    if (mail.enabled) { await mail.sendCode(email, makeCode(email, 'verify'), 'verify'); return { needVerify: true, email }; }
    run('UPDATE users SET verified = 1 WHERE id = ?', u.id);
  }
  return issueSession(u);
}));

app.post('/api/auth/forgot', wrap(async (req) => {
  const email = clean(req.body.email, 254).toLowerCase();
  limit(`forgot:${email}`, 3, 10 * 60 * 1000);
  if (!mail.enabled) fail(400, 'Восстановление по почте не настроено на сервере');
  if (get('SELECT 1 FROM users WHERE email = ?', email)) await mail.sendCode(email, makeCode(email, 'reset'), 'reset');
  return { ok: true };
}));

app.post('/api/auth/reset', wrap(async (req) => {
  const email = clean(req.body.email, 254).toLowerCase();
  const password = String(req.body.password || '');
  if (password.length < 6) fail(400, 'Пароль — минимум 6 символов');
  checkCode(email, 'reset', req.body.code);
  const u = get('SELECT * FROM users WHERE email = ?', email);
  if (!u) fail(404, 'Пользователь не найден');
  run('UPDATE users SET password_hash = ?, verified = 1 WHERE id = ?', hashPassword(password), u.id);
  run('DELETE FROM sessions WHERE user_id = ?', u.id);
  return issueSession(u);
}));

app.post('/api/auth/logout', auth, wrap(async (req) => {
  run('DELETE FROM sessions WHERE token = ?', req.headers.authorization.slice(7));
}));

// ───────────────────────── уведомления ─────────────────────────
// Android-сервис держит этот запрос открытым и получает новые сообщения, даже когда приложение закрыто
app.get('/api/notifications/poll', auth, wrap(async (req) => {
  const after = Math.max(-1, Number(req.query.after) || 0);
  const wait = Math.min(50, Math.max(0, Number(req.query.wait) || 0));
  return notify.poll(req.user.id, after, wait);
}));
app.get('/api/push/key', (_req, res) => res.json({ key: notify.publicKey }));
app.post('/api/push/subscribe', auth, wrap(async (req) => {
  if (!notify.subscribe(req.user.id, req.body?.subscription)) fail(400, 'Неверная подписка');
}));
app.post('/api/push/unsubscribe', auth, wrap(async (req) => { notify.unsubscribe(req.body?.endpoint); }));

// ───────────────────────── ассистент Санёк ─────────────────────────
app.get('/api/assistant/memory', auth, wrap(async (req) => ({
  enabled: assistant.enabled(), botId: assistant.BOT_ID(),
  facts: all('SELECT id, fact, created_at AS createdAt FROM bot_memory WHERE user_id = ? ORDER BY id DESC', req.user.id),
})));
app.delete('/api/assistant/memory/:id', auth, wrap(async (req) => {
  if (req.params.id === 'all') run('DELETE FROM bot_memory WHERE user_id = ?', req.user.id);
  else run('DELETE FROM bot_memory WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id);
}));

// ───────────────────────── профиль и пользователи ─────────────────────────
app.get('/api/me', auth, wrap(async (req) => me(req.user)));

app.patch('/api/me', auth, wrap(async (req) => {
  const u = req.user; const b = req.body;
  const name = b.name !== undefined ? clean(b.name, 64) : u.name;
  if (!name) fail(400, 'Имя не может быть пустым');
  let username = b.username !== undefined ? clean(b.username, 32).replace(/^@/, '') : u.username;
  if (username === '') username = null;
  if (username && !/^[a-zA-Z0-9_]{4,32}$/.test(username)) fail(400, 'Юзернейм: 4–32 символа, латиница, цифры и _');
  if (username && get('SELECT 1 FROM users WHERE username = ? AND id != ?', username, u.id)) fail(409, 'Этот юзернейм занят');
  const bio = b.bio !== undefined ? clean(b.bio, 200) : u.bio;
  const avatar = b.avatar !== undefined ? (b.avatar ? clean(b.avatar, 300) : null) : u.avatar;
  const statusEmoji = b.statusEmoji !== undefined ? (clean(b.statusEmoji, 16) || null) : u.status_emoji;
  const statusText = b.statusText !== undefined ? (clean(b.statusText, 70) || null) : u.status_text;
  run('UPDATE users SET name = ?, username = ?, bio = ?, avatar = ?, status_emoji = ?, status_text = ? WHERE id = ?', name, username, bio, avatar, statusEmoji, statusText, u.id);
  const fresh = userById(u.id);
  broadcastUser(fresh);
  return me(fresh);
}));

app.post('/api/me/password', auth, wrap(async (req) => {
  if (!checkPassword(String(req.body.oldPassword || ''), req.user.password_hash)) fail(400, 'Текущий пароль неверен');
  const pw = String(req.body.newPassword || '');
  if (pw.length < 6) fail(400, 'Пароль — минимум 6 символов');
  run('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(pw), req.user.id);
}));

app.delete('/api/me', auth, wrap(async (req) => {
  if (!checkPassword(String(req.body.password || ''), req.user.password_hash)) fail(400, 'Неверный пароль');
  const id = req.user.id;
  tx(() => {
    run('UPDATE messages SET user_id = NULL WHERE user_id = ?', id);
    run('UPDATE chats SET created_by = NULL WHERE created_by = ?', id);
    run('DELETE FROM chats WHERE type IN (\'saved\') AND id IN (SELECT chat_id FROM chat_members WHERE user_id = ?)', id);
    run('DELETE FROM users WHERE id = ?', id);
  });
  io.in(`user:${id}`).disconnectSockets(true);
}));

app.get('/api/users/search', auth, wrap(async (req) => {
  const q = clean(req.query.q, 64).replace(/^@/, '');
  if (q.length < 2) return [];
  const like = `%${q.replace(/[%_]/g, '')}%`;
  const pid = q.replace(/[\s#-]/g, '');
  return all(`SELECT * FROM users WHERE id != ? AND verified = 1 AND (name LIKE ? OR username LIKE ? OR email = ? OR public_id = ?) ORDER BY public_id = ? DESC LIMIT 30`,
    req.user.id, like, like, q.toLowerCase(), pid, pid).map(publicUser);
}));

app.get('/api/users/:id', auth, wrap(async (req) => {
  const u = userById(Number(req.params.id));
  if (!u) fail(404, 'Пользователь не найден');
  const res = publicUser(u);
  res.isContact = !!get('SELECT 1 FROM contacts WHERE user_id = ? AND contact_id = ?', req.user.id, u.id);
  res.relation = u.id === req.user.id ? 'me' : relation(req.user.id, u.id);
  res.blocked = !!get('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', req.user.id, u.id);
  return res;
}));

// ───────────────────────── друзья по ID ─────────────────────────
function relation(me, otherId) {
  if (get('SELECT 1 FROM contacts WHERE user_id = ? AND contact_id = ?', me, otherId) &&
      get('SELECT 1 FROM contacts WHERE user_id = ? AND contact_id = ?', otherId, me)) return 'friend';
  if (get('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?', me, otherId)) return 'outgoing';
  if (get('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?', otherId, me)) return 'incoming';
  return 'none';
}
function friendsData(uid) {
  return {
    friends: all(`SELECT u.* FROM contacts a JOIN contacts b ON b.user_id = a.contact_id AND b.contact_id = a.user_id
                  JOIN users u ON u.id = a.contact_id WHERE a.user_id = ? ORDER BY u.name`, uid).map(publicUser),
    incoming: all('SELECT u.* FROM friend_requests r JOIN users u ON u.id = r.from_id WHERE r.to_id = ? ORDER BY r.created_at DESC', uid).map(publicUser),
    outgoing: all('SELECT u.* FROM friend_requests r JOIN users u ON u.id = r.to_id WHERE r.from_id = ? ORDER BY r.created_at DESC', uid).map(publicUser),
  };
}
function emitFriends(...ids) { for (const id of ids) io.to(`user:${id}`).emit('friends:update', friendsData(id)); }
function makeFriends(a, b) {
  run('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)', a, b, b, a);
  run('INSERT OR IGNORE INTO contacts (user_id, contact_id) VALUES (?,?)', a, b);
  run('INSERT OR IGNORE INTO contacts (user_id, contact_id) VALUES (?,?)', b, a);
  try { extras.afterFriends(a, b); } catch (e) { console.error('xp', e); }
}
function friendIds(uid) {
  return all('SELECT a.contact_id AS id FROM contacts a JOIN contacts b ON b.user_id = a.contact_id AND b.contact_id = a.user_id WHERE a.user_id = ?', uid).map((r) => r.id);
}

app.get('/api/friends', auth, wrap(async (req) => friendsData(req.user.id)));

app.get('/api/users/by-id/:pid', auth, wrap(async (req) => {
  const u = get('SELECT * FROM users WHERE public_id = ? AND verified = 1', String(req.params.pid).replace(/\D/g, ''));
  if (!u) fail(404, 'Никого с таким ID нет');
  return { ...publicUser(u), relation: u.id === req.user.id ? 'me' : relation(req.user.id, u.id) };
}));

app.post('/api/friends/request', auth, wrap(async (req) => {
  limit(`freq:${req.user.id}`, 30, 60 * 60 * 1000);
  const pid = String(req.body.publicId || '').replace(/\D/g, '');
  const u = req.body.userId ? userById(Number(req.body.userId)) : get('SELECT * FROM users WHERE public_id = ? AND verified = 1', pid);
  if (!u) fail(404, 'Никого с таким ID нет');
  if (u.id === req.user.id) fail(400, 'Это ваш собственный ID');
  if (get('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', u.id, req.user.id)) fail(403, 'Пользователь ограничил заявки');
  const rel = relation(req.user.id, u.id);
  if (rel === 'friend') return { status: 'friend', user: publicUser(u) };
  if (rel === 'incoming' || u.id === assistant.BOT_ID()) { makeFriends(req.user.id, u.id); emitFriends(req.user.id, u.id); return { status: 'friend', user: publicUser(u) }; }
  run('INSERT OR IGNORE INTO friend_requests (from_id, to_id, created_at) VALUES (?,?,?)', req.user.id, u.id, now());
  emitFriends(req.user.id, u.id);
  io.to(`user:${u.id}`).emit('friends:request', publicUser(req.user));
  return { status: 'outgoing', user: publicUser(u) };
}));

app.post('/api/friends/:id/accept', auth, wrap(async (req) => {
  const id = Number(req.params.id);
  if (!get('SELECT 1 FROM friend_requests WHERE from_id = ? AND to_id = ?', id, req.user.id)) fail(404, 'Заявка не найдена');
  makeFriends(req.user.id, id);
  emitFriends(req.user.id, id);
  io.to(`user:${id}`).emit('friends:accepted', publicUser(req.user));
}));

app.post('/api/friends/:id/decline', auth, wrap(async (req) => {
  const id = Number(req.params.id);
  run('DELETE FROM friend_requests WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)', id, req.user.id, req.user.id, id);
  emitFriends(req.user.id, id);
}));

app.delete('/api/friends/:id', auth, wrap(async (req) => {
  const id = Number(req.params.id);
  run('DELETE FROM contacts WHERE (user_id = ? AND contact_id = ?) OR (user_id = ? AND contact_id = ?)', req.user.id, id, id, req.user.id);
  emitFriends(req.user.id, id);
}));

app.get('/api/contacts', auth, wrap(async (req) =>
  all('SELECT u.* FROM contacts c JOIN users u ON u.id = c.contact_id WHERE c.user_id = ? ORDER BY u.name', req.user.id).map(publicUser)));

app.post('/api/contacts/:id', auth, wrap(async (req) => {
  const id = Number(req.params.id);
  if (!userById(id) || id === req.user.id) fail(404, 'Пользователь не найден');
  run('INSERT OR IGNORE INTO contacts (user_id, contact_id) VALUES (?,?)', req.user.id, id);
}));
app.delete('/api/contacts/:id', auth, wrap(async (req) => {
  run('DELETE FROM contacts WHERE user_id = ? AND contact_id = ?', req.user.id, Number(req.params.id));
}));

app.post('/api/blocks/:id', auth, wrap(async (req) => {
  const id = Number(req.params.id);
  if (req.body.blocked) run('INSERT OR IGNORE INTO blocks (user_id, blocked_id) VALUES (?,?)', req.user.id, id);
  else run('DELETE FROM blocks WHERE user_id = ? AND blocked_id = ?', req.user.id, id);
  const c = get('SELECT id FROM chats WHERE private_key = ?', [req.user.id, id].sort((a, b) => a - b).join(':'));
  if (c) emitChatUpdate(c.id);
}));

// ───────────────────────── чаты ─────────────────────────
app.get('/api/chats', auth, wrap(async (req) => {
  ensureSavedChat(req.user.id);
  assistant.ensureBotChat(req.user.id);
  return all('SELECT chat_id FROM chat_members WHERE user_id = ?', req.user.id)
    .map((r) => chatView(r.chat_id, req.user.id)).filter(Boolean);
}));

app.get('/api/chats/:id', auth, wrap(async (req) => {
  const v = chatView(Number(req.params.id), req.user.id);
  if (!v) fail(404, 'Чат не найден');
  return v;
}));

app.post('/api/chats/private', auth, wrap(async (req) => {
  const otherId = Number(req.body.userId);
  if (otherId === req.user.id) return chatView(ensureSavedChat(req.user.id), req.user.id);
  if (!userById(otherId)) fail(404, 'Пользователь не найден');
  const key = [req.user.id, otherId].sort((a, b) => a - b).join(':');
  let c = get('SELECT id FROM chats WHERE private_key = ?', key);
  if (!c) {
    const id = tx(() => {
      const r = run('INSERT INTO chats (type, private_key, created_by, created_at) VALUES (\'private\', ?, ?, ?)', key, req.user.id, now());
      const id = Number(r.lastInsertRowid);
      run('INSERT INTO chat_members (chat_id, user_id, joined_at) VALUES (?,?,?)', id, req.user.id, now());
      run('INSERT INTO chat_members (chat_id, user_id, joined_at) VALUES (?,?,?)', id, otherId, now());
      return id;
    });
    c = { id };
    joinRoom(req.user.id, id); joinRoom(otherId, id);
  }
  return chatView(c.id, req.user.id);
}));

app.post('/api/chats/group', auth, wrap(async (req) => {
  const type = req.body.type === 'channel' ? 'channel' : 'group';
  const title = clean(req.body.title, 64);
  if (!title) fail(400, 'Введите название');
  const ids = [...new Set((req.body.memberIds || []).map(Number))].filter((id) => id !== req.user.id && userById(id));
  const id = tx(() => {
    const r = run('INSERT INTO chats (type, title, description, avatar, color, created_by, created_at) VALUES (?,?,?,?,?,?,?)',
      type, title, clean(req.body.description, 255), req.body.avatar || null, crypto.randomInt(0, 8), req.user.id, now());
    const id = Number(r.lastInsertRowid);
    run('INSERT INTO chat_members (chat_id, user_id, role, joined_at) VALUES (?,?,\'owner\',?)', id, req.user.id, now());
    for (const uid of ids) run('INSERT INTO chat_members (chat_id, user_id, joined_at) VALUES (?,?,?)', id, uid, now());
    return id;
  });
  joinRoom(req.user.id, id);
  ids.forEach((uid) => joinRoom(uid, id));
  systemMessage(id, `${req.user.name} ${type === 'channel' ? 'создал(а) канал' : 'создал(а) группу'} «${title}»`);
  return chatView(id, req.user.id);
}));

function requireAdmin(chatId, userId) {
  const m = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, userId);
  if (!m) fail(404, 'Чат не найден');
  if (m.role !== 'owner' && m.role !== 'admin') fail(403, 'Нужны права администратора');
}

app.patch('/api/chats/:id', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  const c = get('SELECT * FROM chats WHERE id = ?', chatId);
  if (!c || !isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  const b = req.body;
  // личные настройки
  for (const f of ['pinned', 'muted', 'archived']) {
    if (b[f] !== undefined) run(`UPDATE chat_members SET ${f} = ? WHERE chat_id = ? AND user_id = ?`, b[f] ? 1 : 0, chatId, req.user.id);
  }
  // настройки группы
  if (b.title !== undefined || b.description !== undefined || b.avatar !== undefined) {
    if (c.type !== 'group' && c.type !== 'channel') fail(400, 'Нельзя изменить');
    requireAdmin(chatId, req.user.id);
    const title = b.title !== undefined ? clean(b.title, 64) || c.title : c.title;
    run('UPDATE chats SET title = ?, description = ?, avatar = ? WHERE id = ?', title,
      b.description !== undefined ? clean(b.description, 255) : c.description,
      b.avatar !== undefined ? b.avatar || null : c.avatar, chatId);
    if (title !== c.title) systemMessage(chatId, `${req.user.name} изменил(а) название на «${title}»`);
    emitChatUpdate(chatId);
  }
  return chatView(chatId, req.user.id);
}));

app.get('/api/chats/:id/members', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  if (!isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  return all('SELECT u.*, m.role FROM chat_members m JOIN users u ON u.id = m.user_id WHERE m.chat_id = ? ORDER BY m.role = \'owner\' DESC, m.role = \'admin\' DESC, u.name',
    chatId).map((u) => ({ ...publicUser(u), role: u.role }));
}));

app.post('/api/chats/:id/members', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  const c = get('SELECT * FROM chats WHERE id = ?', chatId);
  if (!c || (c.type !== 'group' && c.type !== 'channel')) fail(400, 'Нельзя добавить участников');
  requireAdmin(chatId, req.user.id);
  const added = [];
  for (const uid of (req.body.userIds || []).map(Number)) {
    const u = userById(uid);
    if (!u || isMember(chatId, uid)) continue;
    run('INSERT INTO chat_members (chat_id, user_id, joined_at) VALUES (?,?,?)', chatId, uid, now());
    joinRoom(uid, chatId); added.push(u.name);
  }
  if (added.length) systemMessage(chatId, `${req.user.name} добавил(а): ${added.join(', ')}`);
  return chatView(chatId, req.user.id);
}));

app.delete('/api/chats/:id/members/:uid', auth, wrap(async (req) => {
  const chatId = Number(req.params.id); const uid = Number(req.params.uid);
  const c = get('SELECT * FROM chats WHERE id = ?', chatId);
  if (!c || !isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  if (uid !== req.user.id) requireAdmin(chatId, req.user.id);
  const target = userById(uid);
  if (c.type === 'private' || c.type === 'saved') {
    // «удалить чат» для личного — просто скрываем историю у себя
    run('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, req.user.id);
    if (!get('SELECT 1 FROM chat_members WHERE chat_id = ?', chatId)) run('DELETE FROM chats WHERE id = ?', chatId);
    io.in(`user:${req.user.id}`).socketsLeave(`chat:${chatId}`);
    return { ok: true };
  }
  const wasOwner = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, uid)?.role === 'owner';
  run('DELETE FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, uid);
  io.in(`user:${uid}`).socketsLeave(`chat:${chatId}`);
  io.to(`user:${uid}`).emit('chat:removed', { chatId });
  const left = get('SELECT user_id FROM chat_members WHERE chat_id = ? ORDER BY joined_at LIMIT 1', chatId);
  if (!left) { run('DELETE FROM chats WHERE id = ?', chatId); return { ok: true }; }
  if (wasOwner) run('UPDATE chat_members SET role = \'owner\' WHERE chat_id = ? AND user_id = ?', chatId, left.user_id);
  systemMessage(chatId, uid === req.user.id ? `${target?.name || 'Пользователь'} покинул(а) чат` : `${req.user.name} удалил(а) ${target?.name}`);
  return { ok: true };
}));

app.post('/api/chats/:id/admins/:uid', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  const m = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, req.user.id);
  if (m?.role !== 'owner') fail(403, 'Только владелец может назначать админов');
  run('UPDATE chat_members SET role = ? WHERE chat_id = ? AND user_id = ? AND role != \'owner\'',
    req.body.admin ? 'admin' : 'member', chatId, Number(req.params.uid));
}));

app.get('/api/chats/:id/messages', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  if (!isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  const before = Number(req.query.before) || Number.MAX_SAFE_INTEGER;
  const lim = Math.min(Number(req.query.limit) || 50, 100);
  const rows = all('SELECT * FROM messages WHERE chat_id = ? AND id < ? ORDER BY id DESC LIMIT ?', chatId, before, lim);
  return rows.reverse().map(messageView);
}));

app.get('/api/chats/:id/search', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  if (!isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  const q = clean(req.query.q, 100);
  if (!q) return [];
  return all('SELECT * FROM messages WHERE chat_id = ? AND deleted = 0 AND text LIKE ? ORDER BY id DESC LIMIT 50', chatId, `%${q}%`).map(messageView);
}));

app.get('/api/chats/:id/media', auth, wrap(async (req) => {
  const chatId = Number(req.params.id);
  if (!isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
  return all('SELECT * FROM messages WHERE chat_id = ? AND deleted = 0 AND type IN (\'image\',\'video\') ORDER BY id DESC LIMIT 60', chatId).map(messageView);
}));

// ───────────────────────── файлы ─────────────────────────
app.post('/api/upload', auth, express.raw({ type: () => true, limit: MAX_UPLOAD }), wrap(async (req) => {
  if (!req.body || !req.body.length) fail(400, 'Пустой файл');
  const original = decodeURIComponent(req.headers['x-file-name'] || 'file');
  const ext = (path.extname(original).toLowerCase().match(/^\.[a-z0-9]{1,8}$/) || [''])[0];
  const name = `${crypto.randomBytes(12).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), req.body);
  await persist.saveFile(name, req.body);
  return { url: `/uploads/${name}`, name: original.slice(0, 200), size: req.body.length };
}));
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true }));
// Файла нет на диске (сервер перезапускался) — достаём из Postgres
app.get('/uploads/:name', wrap(async (req, res) => {
  const name = req.params.name;
  if (!/^[a-f0-9]{24}(\.[a-z0-9]{1,8})?$/.test(name)) fail(404, 'Файл не найден');
  const data = await persist.loadFile(name);
  if (!data) fail(404, 'Файл не найден');
  fs.writeFileSync(path.join(UPLOAD_DIR, name), data);
  res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
  res.type(path.extname(name) || 'application/octet-stream').send(data);
}));

extras.init({
  app, io, auth, wrap, fail, clean, limit, createMessage, emitChatUpdate, messageView, publicUser, userById,
  isMember, memberIds, broadcastUser, systemMessage, requireAdmin, friendIds, assistant, botId: () => assistant.BOT_ID(),
});

app.get('/health', (_req, res) => res.send('ok'));
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h' }));
app.get(/^\/(?!api|uploads|socket\.io).*/, (_req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

// ───────────────────────── реальное время ─────────────────────────
function broadcastUser(u) {
  const pu = publicUser(u);
  const chatIds = all('SELECT chat_id FROM chat_members WHERE user_id = ?', u.id).map((r) => r.chat_id);
  for (const cid of chatIds) io.to(`chat:${cid}`).emit('user:update', pu);
}

io.use((socket, next) => {
  const u = userFromToken(socket.handshake.auth?.token);
  if (!u) return next(new Error('unauthorized'));
  socket.userId = u.id; next();
});

io.on('connection', (socket) => {
  const uid = socket.userId;
  socket.join(`user:${uid}`);
  for (const r of all('SELECT chat_id FROM chat_members WHERE user_id = ?', uid)) socket.join(`chat:${r.chat_id}`);
  online.set(uid, (online.get(uid) || 0) + 1);
  if (online.get(uid) === 1) broadcastUser(userById(uid));
  extras.onSocket(socket);

  const ack = (cb, fn) => {
    try { const r = fn(); if (typeof cb === 'function') cb({ ok: true, ...r }); }
    catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      if (typeof cb === 'function') cb({ ok: false, error: e instanceof HttpError ? e.message : 'Ошибка' });
    }
  };

  socket.on('message:send', (d = {}, cb) => ack(cb, () => {
    const chatId = Number(d.chatId);
    const c = get('SELECT * FROM chats WHERE id = ?', chatId);
    const mem = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, uid);
    if (!c || !mem) fail(404, 'Чат не найден');
    if (c.type === 'channel' && mem.role === 'member') fail(403, 'Писать в канал могут только админы');
    if (c.type === 'private') {
      const peer = memberIds(chatId).find((id) => id !== uid);
      if (get('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', peer, uid)) fail(403, 'Пользователь ограничил сообщения');
      if (get('SELECT 1 FROM blocks WHERE user_id = ? AND blocked_id = ?', uid, peer)) fail(403, 'Вы заблокировали пользователя');
    }
    const type = ['text', 'image', 'video', 'file', 'voice', 'sticker', 'poll', 'circle'].includes(d.type) ? d.type : 'text';
    const text = clean(d.text, 4096);
    if (type === 'text' && !text) fail(400, 'Пустое сообщение');
    const fileUrl = d.fileUrl && /^\/uploads\/[a-f0-9]{24}(\.[a-z0-9]{1,8})?$/.test(d.fileUrl) ? d.fileUrl : null;
    if (['image', 'video', 'file', 'voice', 'circle'].includes(type) && !fileUrl) fail(400, 'Файл не найден');
    const meta = type === 'poll' ? extras.pollMeta(d, clean) : null;
    const replyTo = d.replyTo && get('SELECT id FROM messages WHERE id = ? AND chat_id = ?', Number(d.replyTo), chatId) ? Number(d.replyTo) : null;
    const msg = createMessage(chatId, uid, {
      type, text, fileUrl, fileName: clean(d.fileName, 200) || null, fileSize: Number(d.fileSize) || null,
      duration: Number(d.duration) || null, replyTo, forwardedFrom: clean(d.forwardedFrom, 64) || null,
      effect: d.effect, meta,
    });
    return { message: msg };
  }));

  socket.on('message:forward', (d = {}, cb) => ack(cb, () => {
    const src = get('SELECT * FROM messages WHERE id = ?', Number(d.messageId));
    if (!src || src.deleted || !isMember(src.chat_id, uid) || src.type === 'call') fail(404, 'Сообщение не найдено');
    const targetId = Number(d.chatId);
    const target = get('SELECT type FROM chats WHERE id = ?', targetId);
    const role = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', targetId, uid)?.role;
    if (!target || !role) fail(404, 'Чат не найден');
    if (target.type === 'channel' && role === 'member') fail(403, 'Нет прав');
    const author = src.forwarded_from || (src.user_id ? userById(src.user_id)?.name : null) || 'Н-Мс';
    createMessage(targetId, uid, {
      type: src.type, text: src.text, fileUrl: src.file_url, fileName: src.file_name, fileSize: src.file_size,
      duration: src.duration, forwardedFrom: author, meta: extras.parseMeta(src),
    });
    return {};
  }));

  socket.on('message:edit', (d = {}, cb) => ack(cb, () => {
    const m = get('SELECT * FROM messages WHERE id = ?', Number(d.id));
    if (!m || m.user_id !== uid || m.deleted) fail(403, 'Нельзя изменить');
    const text = clean(d.text, 4096);
    if (!text && m.type === 'text') fail(400, 'Пустое сообщение');
    run('UPDATE messages SET text = ?, edited_at = ? WHERE id = ?', text, now(), m.id);
    io.to(`chat:${m.chat_id}`).emit('message:update', messageView(get('SELECT * FROM messages WHERE id = ?', m.id)));
    emitChatUpdate(m.chat_id);
    return {};
  }));

  socket.on('message:delete', (d = {}, cb) => ack(cb, () => {
    const m = get('SELECT * FROM messages WHERE id = ?', Number(d.id));
    if (!m) fail(404, 'Не найдено');
    const role = get('SELECT role FROM chat_members WHERE chat_id = ? AND user_id = ?', m.chat_id, uid)?.role;
    if (!role) fail(404, 'Не найдено');
    if (m.user_id !== uid && role === 'member') fail(403, 'Нельзя удалить чужое сообщение');
    run('UPDATE messages SET deleted = 1, text = \'\', file_url = NULL WHERE id = ?', m.id);
    run('DELETE FROM reactions WHERE message_id = ?', m.id);
    run('DELETE FROM pinned_messages WHERE message_id = ?', m.id);
    io.to(`chat:${m.chat_id}`).emit('message:update', messageView(get('SELECT * FROM messages WHERE id = ?', m.id)));
    emitChatUpdate(m.chat_id);
    return {};
  }));

  socket.on('message:react', (d = {}, cb) => ack(cb, () => {
    const m = get('SELECT * FROM messages WHERE id = ?', Number(d.id));
    if (!m || !isMember(m.chat_id, uid) || m.deleted) fail(404, 'Не найдено');
    const emoji = clean(d.emoji, 16);
    const cur = get('SELECT emoji FROM reactions WHERE message_id = ? AND user_id = ?', m.id, uid);
    if (!emoji || cur?.emoji === emoji) run('DELETE FROM reactions WHERE message_id = ? AND user_id = ?', m.id, uid);
    else run('INSERT INTO reactions (message_id, user_id, emoji) VALUES (?,?,?) ON CONFLICT(message_id, user_id) DO UPDATE SET emoji = excluded.emoji', m.id, uid, emoji);
    io.to(`chat:${m.chat_id}`).emit('message:update', messageView(m));
    return {};
  }));

  socket.on('message:pin', (d = {}, cb) => ack(cb, () => {
    const m = get('SELECT * FROM messages WHERE id = ?', Number(d.id));
    if (!m || !isMember(m.chat_id, uid)) fail(404, 'Не найдено');
    const c = get('SELECT type FROM chats WHERE id = ?', m.chat_id);
    if (c.type === 'group' || c.type === 'channel') requireAdmin(m.chat_id, uid);
    if (d.pin) {
      run('INSERT OR IGNORE INTO pinned_messages (chat_id, message_id) VALUES (?,?)', m.chat_id, m.id);
      systemMessage(m.chat_id, `${userById(uid).name} закрепил(а) сообщение`);
    } else {
      run('DELETE FROM pinned_messages WHERE chat_id = ? AND message_id = ?', m.chat_id, m.id);
      emitChatUpdate(m.chat_id);
    }
    return {};
  }));

  socket.on('chat:read', (d = {}) => {
    const chatId = Number(d.chatId); const mid = Number(d.messageId);
    const mem = get('SELECT last_read_id FROM chat_members WHERE chat_id = ? AND user_id = ?', chatId, uid);
    if (!mem || mid <= mem.last_read_id) return;
    run('UPDATE chat_members SET last_read_id = ? WHERE chat_id = ? AND user_id = ?', mid, chatId, uid);
    io.to(`chat:${chatId}`).emit('chat:read', { chatId, userId: uid, messageId: mid });
    io.to(`user:${uid}`).emit('chat:update', chatView(chatId, uid));
  });

  socket.on('typing', (d = {}) => {
    const chatId = Number(d.chatId);
    if (!isMember(chatId, uid)) return;
    socket.to(`chat:${chatId}`).emit('typing', { chatId, userId: uid, name: userById(uid)?.name, kind: d.kind === 'recording' ? 'recording' : 'typing' });
  });

  socket.on('disconnect', () => {
    const n = (online.get(uid) || 1) - 1;
    if (n > 0) { online.set(uid, n); return; }
    online.delete(uid);
    run('UPDATE users SET last_seen = ? WHERE id = ?', now(), uid);
    const u = userById(uid);
    if (u) broadcastUser(u);
  });
});

assistant.init({ io, createMessage, emitChatUpdate, joinRoom, messageView });

server.listen(PORT, () => {
  console.log(`Н-Мс запущен: http://localhost:${PORT}`);
  console.log(mail.enabled ? 'Подтверждение почты: включено (SMTP)' : 'Подтверждение почты: выключено (SMTP не настроен)');
  console.log(persist.enabled ? 'Хранилище: Postgres — переписка и файлы сохраняются между перезапусками' : 'Хранилище: только локальный диск (DATABASE_URL не задан)');
  startKeepAlive();
});

// Чтобы бесплатный Render не усыплял сервер (он засыпает после 15 минут без запросов),
// сервер каждые 10 минут сам обращается к своему публичному адресу.
function startKeepAlive() {
  const url = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL;
  if (!url || process.env.KEEP_ALIVE === 'off') return;
  const every = Number(process.env.KEEP_ALIVE_MINUTES || 10) * 60 * 1000;
  let fails = 0;
  const ping = async () => {
    try {
      const r = await fetch(`${url.replace(/\/$/, '')}/health?keepalive=1`, { signal: AbortSignal.timeout(30000) });
      if (fails) console.log(`Keep-alive: снова на связи (${r.status})`);
      fails = 0;
    } catch (e) { if (++fails <= 3) console.log('Keep-alive: не удалось достучаться —', e.message); }
  };
  setInterval(ping, every).unref();
  setTimeout(ping, 60 * 1000).unref();
  console.log(`Keep-alive: пинг ${url} каждые ${every / 60000} мин — сервер не будет засыпать`);
}
