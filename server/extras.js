// Н-Мс — дополнительные возможности:
// опросы, исчезающие сообщения, статусы, опыт и достижения, истории (24 ч),
// аудио/видеозвонки (WebRTC, сигналинг через Socket.IO), проверка обновлений APK.
const crypto = require('crypto');
const { get, all, run } = require('./db');

const now = () => Date.now();
const MSK = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));

// ─────────── уровни и достижения ───────────
const LEVELS = [
  { xp: 0, title: 'Новенький', emoji: '🐣' },
  { xp: 50, title: 'Свой', emoji: '🤝' },
  { xp: 200, title: 'Пацан', emoji: '😎' },
  { xp: 600, title: 'Уважаемый', emoji: '🎩' },
  { xp: 1500, title: 'Авторитет района', emoji: '👑' },
  { xp: 4000, title: 'Легенда района', emoji: '🏆' },
];
function level(xp) {
  xp = Number(xp) || 0;
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const next = LEVELS[i + 1];
  return { level: i + 1, title: LEVELS[i].title, emoji: LEVELS[i].emoji, xp, from: LEVELS[i].xp, next: next ? next.xp : null };
}
const ACH = {
  first_msg: { title: 'Первое слово', emoji: '💬', desc: 'Отправить первое сообщение' },
  msgs_100: { title: 'Болтун', emoji: '🗣️', desc: 'Отправить 100 сообщений' },
  msgs_1000: { title: 'Голос района', emoji: '📢', desc: 'Отправить 1000 сообщений' },
  friend_1: { title: 'Свой человек', emoji: '🤝', desc: 'Завести первого друга' },
  friends_5: { title: 'Своя компания', emoji: '👥', desc: '5 друзей' },
  sanyok: { title: 'Знаком с Саньком', emoji: '😎', desc: 'Написать Саньку' },
  first_poll: { title: 'Демократия', emoji: '📊', desc: 'Создать опрос' },
  first_story: { title: 'На виду', emoji: '📸', desc: 'Выложить историю' },
  first_call: { title: 'Созвон', emoji: '📞', desc: 'Поговорить по звонку' },
  first_circle: { title: 'Кружочек', emoji: '⭕', desc: 'Записать видеокружок' },
  night_owl: { title: 'Ночная сова', emoji: '🦉', desc: 'Написать с 2 до 5 ночи' },
  effects: { title: 'Фейерверкер', emoji: '🎆', desc: 'Отправить сообщение с эффектом' },
};

let C = null; // контекст из index.js

function addXp(userId, n) {
  if (!userId || userId === C.botId()) return;
  const u = get('SELECT xp FROM users WHERE id = ?', userId);
  if (!u) return;
  const before = level(u.xp);
  run('UPDATE users SET xp = COALESCE(xp, 0) + ? WHERE id = ?', n, userId);
  const after = level((u.xp || 0) + n);
  if (after.level > before.level) {
    C.io.to(`user:${userId}`).emit('xp:level', after);
    const fresh = C.userById(userId);
    if (fresh) C.broadcastUser(fresh);
  }
}
function achieve(userId, code) {
  if (!userId || userId === C.botId() || !ACH[code]) return;
  const r = run('INSERT OR IGNORE INTO achievements (user_id, code, at) VALUES (?,?,?)', userId, code, now());
  if (r.changes) {
    C.io.to(`user:${userId}`).emit('achievement', { code, ...ACH[code] });
    addXp(userId, 10);
  }
}

// Вызывается после каждого нового сообщения
const xpCooldown = new Map();
function afterMessage(msg) {
  const uid = msg.userId;
  if (!uid || uid === C.botId() || msg.type === 'system' || msg.type === 'call') return;
  const t = now();
  if (t - (xpCooldown.get(uid) || 0) > 4000) { xpCooldown.set(uid, t); addXp(uid, msg.type === 'poll' ? 5 : msg.type === 'circle' ? 3 : 1); }
  achieve(uid, 'first_msg');
  const cnt = get('SELECT COUNT(*) AS n FROM messages WHERE user_id = ?', uid).n;
  if (cnt >= 100) achieve(uid, 'msgs_100');
  if (cnt >= 1000) achieve(uid, 'msgs_1000');
  if (msg.type === 'poll') achieve(uid, 'first_poll');
  if (msg.type === 'circle') achieve(uid, 'first_circle');
  if (msg.effect) achieve(uid, 'effects');
  const h = MSK().getHours();
  if (h >= 2 && h < 5) achieve(uid, 'night_owl');
  if (C.assistant.isBotChat(msg.chatId)) achieve(uid, 'sanyok');
}
function afterFriends(a, b) {
  for (const id of [a, b]) {
    if (id === C.botId()) continue;
    addXp(id, 10);
    const n = C.friendIds(id).length;
    if (n >= 1) achieve(id, 'friend_1');
    if (n >= 5) achieve(id, 'friends_5');
  }
}

// ─────────── опросы ───────────
function parseMeta(m) { try { return m.meta ? JSON.parse(m.meta) : null; } catch { return null; } }
function pollView(m) {
  const meta = parseMeta(m) || {};
  const votes = (meta.options || []).map(() => []);
  for (const v of all('SELECT user_id, option FROM poll_votes WHERE message_id = ?', m.id)) {
    if (votes[v.option]) votes[v.option].push(v.user_id);
  }
  return { question: meta.question || m.text, options: meta.options || [], multi: !!meta.multi, quiz: meta.quiz ?? null, votes };
}
function pollMeta(d, clean) {
  const options = (Array.isArray(d.options) ? d.options : []).map((o) => clean(o, 100)).filter(Boolean).slice(0, 10);
  if (options.length < 2) C.fail(400, 'Нужно минимум 2 варианта');
  const question = clean(d.text, 300);
  if (!question) C.fail(400, 'Напишите вопрос');
  const quiz = Number.isInteger(d.quiz) && d.quiz >= 0 && d.quiz < options.length ? d.quiz : null;
  return { question, options, multi: !!d.multi && quiz === null, quiz };
}

// ─────────── исчезающие сообщения ───────────
const TTLS = [0, 30, 300, 3600, 86400, 604800];
const TTL_NAMES = { 0: 'выкл', 30: '30 секунд', 300: '5 минут', 3600: '1 час', 86400: '1 день', 604800: '1 неделя' };
function expiresFor(chatId, type) {
  if (type === 'system') return null;
  const c = get('SELECT ttl FROM chats WHERE id = ?', chatId);
  return c?.ttl ? now() + c.ttl * 1000 : null;
}
function sweepExpired() {
  const rows = all('SELECT id, chat_id FROM messages WHERE expires_at IS NOT NULL AND expires_at <= ? LIMIT 500', now());
  if (!rows.length) return;
  const byChat = new Map();
  for (const r of rows) { if (!byChat.has(r.chat_id)) byChat.set(r.chat_id, []); byChat.get(r.chat_id).push(r.id); }
  for (const [chatId, ids] of byChat) {
    for (const id of ids) run('DELETE FROM messages WHERE id = ?', id);
    C.io.to(`chat:${chatId}`).emit('message:remove', { chatId, ids });
    C.emitChatUpdate(chatId);
  }
}

// ─────────── истории ───────────
const STORY_MS = 24 * 3600 * 1000;
function storyView(s, viewerId) {
  const v = {
    id: s.id, userId: s.user_id, type: s.type, fileUrl: s.file_url, text: s.text, color: s.color,
    createdAt: s.created_at, expiresAt: s.expires_at,
    seen: !!get('SELECT 1 FROM story_views WHERE story_id = ? AND user_id = ?', s.id, viewerId),
  };
  if (s.user_id === viewerId) v.views = get('SELECT COUNT(*) AS n FROM story_views WHERE story_id = ?', s.id).n;
  return v;
}
function canSeeStories(viewerId, ownerId) {
  return viewerId === ownerId || C.friendIds(viewerId).includes(ownerId);
}
function storiesFeed(uid) {
  const ids = [uid, ...C.friendIds(uid)];
  const out = [];
  for (const id of ids) {
    const rows = all('SELECT * FROM stories WHERE user_id = ? AND expires_at > ? ORDER BY id', id, now());
    if (!rows.length) continue;
    const stories = rows.map((s) => storyView(s, uid));
    out.push({ user: C.publicUser(C.userById(id)), stories, allSeen: id !== uid && stories.every((s) => s.seen), last: rows[rows.length - 1].created_at });
  }
  const mine = out.filter((x) => x.user.id === uid);
  const rest = out.filter((x) => x.user.id !== uid).sort((a, b) => (a.allSeen - b.allSeen) || (b.last - a.last));
  return [...mine, ...rest];
}
function emitStories(ownerId) {
  for (const id of [ownerId, ...C.friendIds(ownerId)]) C.io.to(`user:${id}`).emit('stories:update');
}

// ─────────── обновления приложения ───────────
let latestCache = { at: 0, data: null };
async function latestApp() {
  if (now() - latestCache.at < 10 * 60 * 1000 && latestCache.data) return latestCache.data;
  const repo = process.env.APP_REPO || 'mukakjukak-byte/Messenger-';
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
      headers: { 'User-Agent': 'n-ms-server', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const list = await r.json();
    let best = null;
    for (const rel of list) {
      const m = /^apk-(\d+)$/.exec(rel.tag_name || '');
      const asset = (rel.assets || []).find((a) => /\.apk$/.test(a.name));
      if (m && asset && (!best || Number(m[1]) > best.build)) {
        best = { build: Number(m[1]), url: asset.browser_download_url, name: rel.name, date: rel.published_at };
      }
    }
    latestCache = { at: now(), data: best };
  } catch (e) {
    console.log('Проверка обновлений:', e.message);
    latestCache.at = now() - 8 * 60 * 1000; // повторим через пару минут
  }
  return latestCache.data;
}

// ─────────── звонки ───────────
const calls = new Map(); // callId -> call
const busyUsers = new Map(); // userId -> callId
function iceServers() {
  const list = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  if (process.env.TURN_URL) {
    list.push({ urls: process.env.TURN_URL.split(',').map((s) => s.trim()), username: process.env.TURN_USER || '', credential: process.env.TURN_PASS || '' });
  }
  return list;
}
function endCall(call, status) {
  if (!calls.has(call.id)) return;
  calls.delete(call.id);
  clearTimeout(call.timer);
  if (busyUsers.get(call.from) === call.id) busyUsers.delete(call.from);
  if (busyUsers.get(call.to) === call.id) busyUsers.delete(call.to);
  const duration = call.startedAt ? Math.round((now() - call.startedAt) / 1000) : 0;
  for (const u of [call.from, call.to]) C.io.to(`user:${u}`).emit('call:ended', { callId: call.id, status, duration });
  if (status === 'done' && duration >= 5) {
    for (const u of [call.from, call.to]) { addXp(u, 5); achieve(u, 'first_call'); }
  }
  try {
    C.createMessage(call.chatId, call.from, { type: 'call', text: '', meta: { video: call.video, status, duration } });
  } catch (e) { console.error('call message', e.message); }
}
function otherSocket(call, socket) {
  return socket.id === call.fromSocket ? call.toSocket : socket.id === call.toSocket ? call.fromSocket : null;
}

function onSocket(socket) {
  const uid = socket.userId;
  const ack = (cb, fn) => {
    try { const r = fn(); if (typeof cb === 'function') cb({ ok: true, ...r }); }
    catch (e) { if (!e.status) console.error(e); if (typeof cb === 'function') cb({ ok: false, error: e.status ? e.message : 'Ошибка' }); }
  };

  socket.on('poll:vote', (d = {}, cb) => ack(cb, () => {
    const m = get('SELECT * FROM messages WHERE id = ?', Number(d.id));
    if (!m || m.type !== 'poll' || m.deleted || !C.isMember(m.chat_id, uid)) C.fail(404, 'Опрос не найден');
    const p = pollView(m);
    let opts = (Array.isArray(d.options) ? d.options : []).map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < p.options.length);
    opts = [...new Set(opts)];
    if (!p.multi) opts = opts.slice(0, 1);
    if (p.quiz !== null && all('SELECT 1 FROM poll_votes WHERE message_id = ? AND user_id = ?', m.id, uid).length) C.fail(400, 'В викторине ответ меняет нельзя');
    run('DELETE FROM poll_votes WHERE message_id = ? AND user_id = ?', m.id, uid);
    for (const o of opts) run('INSERT INTO poll_votes (message_id, user_id, option) VALUES (?,?,?)', m.id, uid, o);
    C.io.to(`chat:${m.chat_id}`).emit('message:update', C.messageView(get('SELECT * FROM messages WHERE id = ?', m.id)));
    return { correct: p.quiz !== null ? opts[0] === p.quiz : undefined };
  }));

  // ── звонки ──
  socket.on('call:start', (d = {}, cb) => ack(cb, () => {
    const chatId = Number(d.chatId);
    const c = get('SELECT * FROM chats WHERE id = ?', chatId);
    if (!c || c.type !== 'private' || !C.isMember(chatId, uid)) C.fail(404, 'Звонить можно только в личке');
    const peer = C.memberIds(chatId).find((id) => id !== uid);
    if (!peer) C.fail(404, 'Собеседник не найден');
    if (peer === C.botId()) C.fail(400, 'Санёк пока не берёт трубку — пиши ему 😉');
    if (get('SELECT 1 FROM blocks WHERE (user_id = ? AND blocked_id = ?) OR (user_id = ? AND blocked_id = ?)', peer, uid, uid, peer)) C.fail(403, 'Звонок недоступен');
    if (busyUsers.has(uid)) C.fail(409, 'Вы уже в звонке');
    const call = { id: crypto.randomBytes(8).toString('hex'), chatId, from: uid, to: peer, video: !!d.video, fromSocket: socket.id, toSocket: null, startedAt: null };
    if (busyUsers.has(peer)) {
      setTimeout(() => { try { C.createMessage(chatId, uid, { type: 'call', text: '', meta: { video: call.video, status: 'busy', duration: 0 } }); } catch { /* ignore */ } }, 10);
      C.fail(409, 'Абонент занят — уже разговаривает');
    }
    calls.set(call.id, call);
    busyUsers.set(uid, call.id); busyUsers.set(peer, call.id);
    call.timer = setTimeout(() => endCall(call, 'missed'), 45 * 1000);
    C.io.to(`user:${peer}`).emit('call:incoming', { callId: call.id, chatId, video: call.video, from: C.publicUser(C.userById(uid)) });
    return { callId: call.id, peer: C.publicUser(C.userById(peer)), iceServers: iceServers() };
  }));

  socket.on('call:accept', (d = {}, cb) => ack(cb, () => {
    const call = calls.get(String(d.callId));
    if (!call || call.to !== uid || call.toSocket) C.fail(404, 'Звонок уже завершён');
    call.toSocket = socket.id;
    call.startedAt = now();
    clearTimeout(call.timer);
    // остальные устройства собеседника перестают звонить
    socket.to(`user:${uid}`).emit('call:ended', { callId: call.id, status: 'elsewhere' });
    C.io.to(call.fromSocket).emit('call:accepted', { callId: call.id });
    return { iceServers: iceServers() };
  }));

  socket.on('call:signal', (d = {}) => {
    const call = calls.get(String(d.callId));
    if (!call) return;
    const to = otherSocket(call, socket);
    if (to && d.data && JSON.stringify(d.data).length < 100000) C.io.to(to).emit('call:signal', { callId: call.id, data: d.data });
  });

  socket.on('call:decline', (d = {}) => {
    const call = calls.get(String(d.callId));
    if (call && call.to === uid && !call.startedAt) endCall(call, 'declined');
  });

  socket.on('call:end', (d = {}) => {
    const call = calls.get(String(d.callId));
    if (!call || (call.from !== uid && call.to !== uid)) return;
    endCall(call, call.startedAt ? 'done' : (uid === call.from ? 'cancelled' : 'declined'));
  });

  socket.on('call:media', (d = {}) => {
    const call = calls.get(String(d.callId));
    if (!call) return;
    const to = otherSocket(call, socket);
    if (to) C.io.to(to).emit('call:media', { callId: call.id, video: !!d.video, muted: !!d.muted });
  });

  socket.on('disconnect', () => {
    for (const call of [...calls.values()]) {
      if (call.fromSocket === socket.id || call.toSocket === socket.id) endCall(call, call.startedAt ? 'done' : 'cancelled');
    }
  });
}

// ─────────── HTTP ───────────
function routes(app) {
  const { auth, wrap, fail, clean } = C;

  // обновление приложения
  app.get('/api/app/latest', wrap(async () => (await latestApp()) || { build: 0 }));

  // настройки звонков
  app.get('/api/call/config', auth, wrap(async () => ({ iceServers: iceServers() })));

  // исчезающие сообщения
  app.post('/api/chats/:id/ttl', auth, wrap(async (req) => {
    const chatId = Number(req.params.id);
    const c = get('SELECT * FROM chats WHERE id = ?', chatId);
    if (!c || !C.isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
    if (c.type === 'group' || c.type === 'channel') C.requireAdmin(chatId, req.user.id);
    const ttl = Number(req.body.ttl) || 0;
    if (!TTLS.includes(ttl)) fail(400, 'Неверное время');
    run('UPDATE chats SET ttl = ? WHERE id = ?', ttl, chatId);
    C.systemMessage(chatId, ttl ? `⏱ ${req.user.name} включил(а) исчезающие сообщения: ${TTL_NAMES[ttl]}` : `⏱ ${req.user.name} выключил(а) исчезающие сообщения`);
    return { ttl };
  }));

  // опыт и достижения
  app.get('/api/me/achievements', auth, wrap(async (req) => {
    const got = new Map(all('SELECT code, at FROM achievements WHERE user_id = ?', req.user.id).map((r) => [r.code, r.at]));
    const u = get('SELECT xp FROM users WHERE id = ?', req.user.id);
    return {
      ...level(u.xp), levels: LEVELS,
      list: Object.entries(ACH).map(([code, a]) => ({ code, ...a, got: got.has(code), at: got.get(code) || null })),
    };
  }));

  // истории
  app.get('/api/stories', auth, wrap(async (req) => storiesFeed(req.user.id)));
  app.post('/api/stories', auth, wrap(async (req) => {
    const b = req.body || {};
    const type = ['image', 'video', 'text'].includes(b.type) ? b.type : null;
    if (!type) fail(400, 'Неверный тип истории');
    const fileUrl = b.fileUrl && /^\/uploads\/[a-f0-9]{24}(\.[a-z0-9]{1,8})?$/.test(b.fileUrl) ? b.fileUrl : null;
    if (type !== 'text' && !fileUrl) fail(400, 'Файл не найден');
    const text = clean(b.text, 500);
    if (type === 'text' && !text) fail(400, 'Пустая история');
    const cnt = get('SELECT COUNT(*) AS n FROM stories WHERE user_id = ? AND expires_at > ?', req.user.id, now()).n;
    if (cnt >= 30) fail(429, 'Слишком много историй за сутки');
    const r = run('INSERT INTO stories (user_id, type, file_url, text, color, created_at, expires_at) VALUES (?,?,?,?,?,?,?)',
      req.user.id, type, fileUrl, text, Number(b.color) || 0, now(), now() + STORY_MS);
    addXp(req.user.id, 5);
    achieve(req.user.id, 'first_story');
    emitStories(req.user.id);
    return storyView(get('SELECT * FROM stories WHERE id = ?', Number(r.lastInsertRowid)), req.user.id);
  }));
  app.post('/api/stories/:id/view', auth, wrap(async (req) => {
    const s = get('SELECT * FROM stories WHERE id = ? AND expires_at > ?', Number(req.params.id), now());
    if (!s || !canSeeStories(req.user.id, s.user_id)) fail(404, 'История не найдена');
    if (s.user_id === req.user.id) return {};
    const emoji = req.body?.emoji ? clean(req.body.emoji, 16) : null;
    run(`INSERT INTO story_views (story_id, user_id, emoji, at) VALUES (?,?,?,?)
      ON CONFLICT(story_id, user_id) DO UPDATE SET emoji = COALESCE(excluded.emoji, story_views.emoji)`, s.id, req.user.id, emoji, now());
    if (emoji) C.io.to(`user:${s.user_id}`).emit('story:reaction', { storyId: s.id, emoji, from: C.publicUser(req.user) });
    return {};
  }));
  app.get('/api/stories/:id/views', auth, wrap(async (req) => {
    const s = get('SELECT * FROM stories WHERE id = ?', Number(req.params.id));
    if (!s || s.user_id !== req.user.id) fail(404, 'История не найдена');
    return all('SELECT v.emoji, v.at, u.* FROM story_views v JOIN users u ON u.id = v.user_id WHERE v.story_id = ? ORDER BY v.at DESC', s.id)
      .map((r) => ({ user: C.publicUser(r), emoji: r.emoji, at: r.at }));
  }));
  app.delete('/api/stories/:id', auth, wrap(async (req) => {
    const r = run('DELETE FROM stories WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id);
    if (!r.changes) fail(404, 'История не найдена');
    emitStories(req.user.id);
  }));

  // ИИ: перевод и краткий пересказ
  app.post('/api/assistant/translate', auth, wrap(async (req) => {
    if (!C.assistant.enabled()) fail(503, 'Санёк не подключён: нужен ANTHROPIC_API_KEY на сервере');
    C.limit(`tr:${req.user.id}`, 30, 60 * 60 * 1000);
    const m = get('SELECT * FROM messages WHERE id = ?', Number(req.body.messageId));
    if (!m || m.deleted || !C.isMember(m.chat_id, req.user.id) || !m.text) fail(404, 'Сообщение не найдено');
    const lang = clean(req.body.lang, 30) || 'русский';
    return { text: await C.assistant.translate(m.text, lang) };
  }));
  app.post('/api/assistant/summary', auth, wrap(async (req) => {
    if (!C.assistant.enabled()) fail(503, 'Санёк не подключён: нужен ANTHROPIC_API_KEY на сервере');
    C.limit(`sum:${req.user.id}`, 10, 60 * 60 * 1000);
    const chatId = Number(req.body.chatId);
    if (!C.isMember(chatId, req.user.id)) fail(404, 'Чат не найден');
    const rows = all(`SELECT m.*, u.name AS author FROM messages m LEFT JOIN users u ON u.id = m.user_id
      WHERE m.chat_id = ? AND m.deleted = 0 AND m.type IN ('text','poll') ORDER BY m.id DESC LIMIT 150`, chatId).reverse();
    if (rows.length < 3) fail(400, 'Пока нечего пересказывать — сообщений мало');
    const lines = rows.map((r) => `[${new Date(r.created_at).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}] ${r.author || 'Система'}: ${r.text}`);
    return { text: await C.assistant.summarize(lines.join('\n')) };
  }));
}

function init(ctx) {
  C = ctx;
  routes(ctx.app);
  setInterval(sweepExpired, 5 * 1000).unref();
  setInterval(() => run('DELETE FROM stories WHERE expires_at < ?', now() - 3600 * 1000), 30 * 60 * 1000).unref();
}

module.exports = { init, onSocket, level, afterMessage, afterFriends, pollView, pollMeta, parseMeta, expiresFor, addXp, achieve };
