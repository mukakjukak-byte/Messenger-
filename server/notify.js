// Н-Мс — уведомления, когда приложение закрыто:
//  • long-poll для Android-сервиса (/api/notifications/poll)
//  • Web Push (VAPID) для браузера / установленного PWA
const webpush = require('web-push');
const { get, all, run } = require('./db');

// VAPID-ключи создаются один раз и хранятся в базе (а значит и в Postgres-снимке)
let vapid = get('SELECT value FROM kv WHERE key = ?', 'vapid');
if (vapid) vapid = JSON.parse(vapid.value);
else {
  vapid = webpush.generateVAPIDKeys();
  run('INSERT INTO kv (key, value) VALUES (?, ?)', 'vapid', JSON.stringify(vapid));
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@n-ms.app', vapid.publicKey, vapid.privateKey);
const publicKey = vapid.publicKey;

function preview(m) {
  if (m.deleted) return 'Сообщение удалено';
  const t = (m.text || '').trim();
  switch (m.type) {
    case 'image': return t ? `📷 ${t}` : '📷 Фото';
    case 'video': return t ? `🎬 ${t}` : '🎬 Видео';
    case 'file': return `📎 ${m.file_name || 'Файл'}`;
    case 'voice': return '🎤 Голосовое сообщение';
    case 'sticker': return `${t} Стикер`;
    case 'circle': return '⭕ Видеосообщение';
    case 'poll': return `📊 Опрос: ${t}`;
    case 'call': {
      let meta = {}; try { meta = JSON.parse(m.meta || '{}'); } catch { /* ignore */ }
      return `${meta.video ? '📹' : '📞'} Пропущенный ${meta.video ? 'видеозвонок' : 'звонок'}`;
    }
    default: return t.length > 180 ? `${t.slice(0, 180)}…` : t;
  }
}

// звонки уведомляем, только если звонок пропущен
const MISSED_ONLY = `(m.type != 'call' OR m.meta LIKE '%"status":"missed"%' OR m.meta LIKE '%"status":"cancelled"%')`;
const isMissedOrNotCall = (m) => m.type !== 'call' || /"status":"(missed|cancelled)"/.test(m.meta || '');

// Ожидающие long-poll запросы: userId -> Set(resolve)
const waiters = new Map();
function wake(userId) {
  const set = waiters.get(userId);
  if (!set) return;
  waiters.delete(userId);
  for (const fn of set) fn();
}

// Непрочитанные новые сообщения пользователя из незаглушенных чатов
function pending(userId, after) {
  const rows = all(`SELECT m.*, c.type AS chat_type, c.title AS chat_title, u.name AS author
    FROM messages m
    JOIN chat_members cm ON cm.chat_id = m.chat_id AND cm.user_id = ?
    JOIN chats c ON c.id = m.chat_id
    LEFT JOIN users u ON u.id = m.user_id
    WHERE m.id > ? AND m.id > cm.last_read_id AND cm.muted = 0
      AND m.user_id IS NOT NULL AND m.user_id != ? AND m.deleted = 0 AND ${MISSED_ONLY}
    ORDER BY m.id ASC LIMIT 30`, userId, after, userId);
  return rows.map((m) => item(m));
}
function item(m) {
  const direct = m.chat_type === 'private';
  return {
    id: m.id, chatId: m.chat_id,
    title: direct ? (m.author || 'Н-Мс') : (m.chat_title || 'Н-Мс'),
    body: direct ? preview(m) : `${m.author || ''}: ${preview(m)}`,
    effect: m.effect || null,
  };
}

async function poll(userId, after, waitSec) {
  if (after < 0) {
    // первый запуск сервиса (after=-1) — просто запоминаем, с какого места следить
    const last = get('SELECT MAX(id) AS id FROM messages').id || 0;
    return { messages: [], last };
  }
  let list = pending(userId, after);
  if (!list.length && waitSec > 0) {
    await new Promise((resolve) => {
      const done = () => { clearTimeout(t); resolve(); };
      const t = setTimeout(() => { waiters.get(userId)?.delete(done); resolve(); }, waitSec * 1000);
      if (!waiters.has(userId)) waiters.set(userId, new Set());
      waiters.get(userId).add(done);
    });
    list = pending(userId, after);
  }
  const last = list.length ? list[list.length - 1].id : after;
  return { messages: list, last };
}

function subscribe(userId, sub) {
  if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return false;
  run(`INSERT INTO push_subs (endpoint, user_id, p256dh, auth, created_at) VALUES (?,?,?,?,?)
       ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`,
  sub.endpoint.slice(0, 1000), userId, String(sub.keys.p256dh).slice(0, 200), String(sub.keys.auth).slice(0, 100), Date.now());
  return true;
}
function unsubscribe(endpoint) { run('DELETE FROM push_subs WHERE endpoint = ?', String(endpoint || '')); }
function unsubscribeUser(userId) { run('DELETE FROM push_subs WHERE user_id = ?', userId); }

async function webPush(userId, payload) {
  const subs = all('SELECT * FROM push_subs WHERE user_id = ?', userId);
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload), { TTL: 60 * 60 * 24, urgency: 'high' });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) unsubscribe(s.endpoint);
      else console.log('Web Push: ошибка', e.statusCode || e.message);
    }
  }
}

// Вызывается после каждого нового сообщения
function onMessage(messageId, isOnline) {
  const m = get(`SELECT m.*, c.type AS chat_type, c.title AS chat_title, u.name AS author
    FROM messages m JOIN chats c ON c.id = m.chat_id LEFT JOIN users u ON u.id = m.user_id WHERE m.id = ?`, messageId);
  if (!m || !m.user_id || m.type === 'system' || !isMissedOrNotCall(m)) return;
  const members = all('SELECT user_id FROM chat_members WHERE chat_id = ? AND user_id != ? AND muted = 0', m.chat_id, m.user_id);
  for (const { user_id: uid } of members) {
    wake(uid);
    if (!isOnline(uid)) webPush(uid, { ...item(m), tag: `chat-${m.chat_id}` }).catch(() => {});
  }
}

module.exports = { publicKey, poll, subscribe, unsubscribe, unsubscribeUser, onMessage, preview };
