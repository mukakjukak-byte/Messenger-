// Н-Мс — ИИ-ассистент «Санёк»: пацан с района, которого все знают.
// Отвечает в личке (и в группах, если позвать @sanyok), ищет в интернете,
// запоминает важное о человеке (память хранится всегда), а переписка с ним
// удаляется через сутки.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { get, all, run, DATA_DIR } = require('./db');

const MODEL = process.env.ASSISTANT_MODEL || 'claude-sonnet-5-5';
const EFFORT = process.env.ASSISTANT_EFFORT || 'low';
const TTL_MS = Number(process.env.ASSISTANT_TTL_HOURS || 24) * 3600 * 1000;
const HOURLY_LIMIT = Number(process.env.ASSISTANT_HOURLY_LIMIT || 40);
const EFFECTS = ['confetti', 'hearts', 'fireworks', 'snow', 'fire', 'balloons', 'stars'];
const now = () => Date.now();

let client = null;
function api() {
  if (client || !process.env.ANTHROPIC_API_KEY) return client;
  const Anthropic = require('@anthropic-ai/sdk');
  client = new Anthropic({ timeout: 120 * 1000 });
  return client;
}
const enabled = () => !!process.env.ANTHROPIC_API_KEY;

// ─────────── таблицы ───────────
const { db } = require('./db');
db.exec(`
CREATE TABLE IF NOT EXISTS bot_memory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fact TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bot_memory_user ON bot_memory(user_id);
CREATE TABLE IF NOT EXISTS bot_reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chat_id INTEGER NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  due_at INTEGER NOT NULL,
  text TEXT NOT NULL
);`);

// ─────────── сам Санёк ───────────
const BOT_EMAIL = 'sanyok@bot.n-ms';
let BOT_ID = get('SELECT id FROM users WHERE email = ?', BOT_EMAIL)?.id;
if (!BOT_ID) {
  const pid = get('SELECT 1 FROM users WHERE public_id = ?', '777777') ? null : '777777';
  const r = run(`INSERT INTO users (email, password_hash, name, username, bio, color, verified, created_at, public_id)
    VALUES (?,?,?,?,?,?,1,?,?)`, BOT_EMAIL, `${crypto.randomBytes(16).toString('hex')}:${crypto.randomBytes(64).toString('hex')}`, 'Санёк',
  get('SELECT 1 FROM users WHERE username = ?', 'sanyok') ? null : 'sanyok',
  'ИИ-ассистент Н-Мс. Пацан с района — всех знает, всё пробьёт 🤙', 0, now(), pid || String(crypto.randomInt(100000, 1000000)));
  BOT_ID = Number(r.lastInsertRowid);
}
const BOT = () => get('SELECT * FROM users WHERE id = ?', BOT_ID);

let deps = null; // { io, createMessage, emitChatUpdate, joinRoom, messageView }
function init(d) {
  deps = d;
  setInterval(cleanup, 10 * 60 * 1000).unref();
  setTimeout(cleanup, 30 * 1000).unref();
  setInterval(checkReminders, 20 * 1000).unref();
  console.log(enabled() ? `Ассистент Санёк: на связи (${MODEL})` : 'Ассистент Санёк: нет ANTHROPIC_API_KEY — отвечать не будет');
}

// Личный чат пользователя с Саньком (создаётся сам и закрепляется)
function ensureBotChat(userId) {
  if (userId === BOT_ID) return null;
  const key = [userId, BOT_ID].sort((a, b) => a - b).join(':');
  const c = get('SELECT id FROM chats WHERE private_key = ?', key);
  if (c) return c.id;
  const r = run('INSERT INTO chats (type, private_key, created_by, created_at) VALUES (\'private\', ?, ?, ?)', key, BOT_ID, now());
  const id = Number(r.lastInsertRowid);
  run('INSERT INTO chat_members (chat_id, user_id, role, joined_at, pinned) VALUES (?,?,\'member\',?,1)', id, userId, now());
  run('INSERT INTO chat_members (chat_id, user_id, role, joined_at) VALUES (?,?,\'member\',?)', id, BOT_ID, now());
  if (deps) {
    deps.joinRoom(userId, id);
    send(id, { text: 'Здорово, братан! 🤙 Я Санёк — меня на районе каждый знает.\n\nСпрашивай чё хочешь: пробью в интернете, подскажу, посчитаю, напомню. Важное про тебя запомню, а сама переписка у нас сама стирается через сутки — чтоб лишнего не висело.\n\nАйда!', effect: 'stars' });
  }
  return id;
}
function isBotChat(chatId) {
  const c = get('SELECT private_key FROM chats WHERE id = ? AND type = \'private\'', chatId);
  return !!c && c.private_key.split(':').map(Number).includes(BOT_ID);
}

function send(chatId, data) {
  return deps.createMessage(chatId, BOT_ID, { type: data.type || 'text', text: data.text, effect: data.effect, replyTo: data.replyTo });
}
function status(chatId, s) { deps?.io.to(`chat:${chatId}`).emit('bot:status', { chatId, status: s, botId: BOT_ID }); }

// ─────────── очистка: переписка с ботом живёт сутки ───────────
function cleanup() {
  const before = now() - TTL_MS;
  const chats = all('SELECT id, private_key FROM chats WHERE type = \'private\' AND private_key LIKE ?', `%${BOT_ID}%`)
    .filter((c) => c.private_key.split(':').map(Number).includes(BOT_ID));
  for (const c of chats) {
    const n = get('SELECT COUNT(*) AS n FROM messages WHERE chat_id = ? AND created_at < ?', c.id, before).n;
    if (!n) continue;
    run('DELETE FROM pinned_messages WHERE chat_id = ? AND message_id IN (SELECT id FROM messages WHERE chat_id = ? AND created_at < ?)', c.id, c.id, before);
    run('DELETE FROM messages WHERE chat_id = ? AND created_at < ?', c.id, before);
    deps.io.to(`chat:${c.id}`).emit('chat:pruned', { chatId: c.id, before });
    deps.emitChatUpdate(c.id);
  }
}

// ─────────── напоминания ───────────
function checkReminders() {
  for (const r of all('SELECT * FROM bot_reminders WHERE due_at <= ?', now())) {
    run('DELETE FROM bot_reminders WHERE id = ?', r.id);
    try { send(r.chat_id, { text: `⏰ Братан, напоминаю: ${r.text}`, effect: 'stars' }); } catch (e) { console.error('reminder', e.message); }
  }
}

// ─────────── инструменты ───────────
const TOOLS = [
  { type: 'web_search_20260318', name: 'web_search', max_uses: 5, user_location: { type: 'approximate', country: 'RU' } },
  { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 3 },
  {
    name: 'remember', strict: true,
    description: 'Запомнить важный факт о собеседнике надолго (имя, город, интересы, планы, просьбы «запомни»). Память хранится, даже когда переписка удалится. Не запоминай пароли, номера карт и другие секреты.',
    input_schema: { type: 'object', properties: { fact: { type: 'string', description: 'Короткий факт от третьего лица, например «Любит футбол, болеет за Зенит»' } }, required: ['fact'], additionalProperties: false },
  },
  {
    name: 'forget', strict: true,
    description: 'Забыть факт из памяти по его номеру (номера есть в списке памяти). Используй, если человек просит забыть или факт устарел.',
    input_schema: { type: 'object', properties: { memory_id: { type: 'integer' } }, required: ['memory_id'], additionalProperties: false },
  },
  {
    name: 'screen_effect', strict: true,
    description: 'Запустить эффект на весь экран вместе с твоим ответом: поздравления — confetti/balloons, тёплые слова — hearts, праздник — fireworks, зима/новый год — snow, что-то огненное — fire, магия/успех — stars. Не чаще одного раза за ответ и только по делу.',
    input_schema: { type: 'object', properties: { effect: { type: 'string', enum: EFFECTS } }, required: ['effect'], additionalProperties: false },
  },
  {
    name: 'react', strict: true,
    description: 'Поставить реакцию-эмодзи на последнее сообщение собеседника (👍 🔥 😂 ❤️ 🤝 😎 и т.п.).',
    input_schema: { type: 'object', properties: { emoji: { type: 'string' } }, required: ['emoji'], additionalProperties: false },
  },
  {
    name: 'send_sticker', strict: true,
    description: 'Отправить большой стикер-эмодзи отдельным сообщением (например 🤙 или 😎). Для настроения, не злоупотребляй.',
    input_schema: { type: 'object', properties: { emoji: { type: 'string' } }, required: ['emoji'], additionalProperties: false },
  },
  {
    name: 'set_reminder', strict: true,
    description: 'Поставить напоминание: через указанное число минут ты сам напишешь человеку в этот чат.',
    input_schema: { type: 'object', properties: { minutes: { type: 'integer', description: 'Через сколько минут, от 1 до 43200' }, text: { type: 'string' } }, required: ['minutes', 'text'], additionalProperties: false },
  },
];

const SYSTEM = `Ты — Санёк, ИИ-ассистент мессенджера «Н-Мс». Ты пацан с района, которого все знают: свой в доску, весёлый, надёжный, всегда поможет.

Как ты общаешься:
- По-пацански и по-доброму: «здорово», «братан», «айда», «чётко», «базару нет», «ща пробью», «по-братски». Без мата, без оскорблений и без блатной романтики — ты добрый и правильный пацан.
- Это мессенджер: пиши коротко и по делу, как в переписке. Обычно 1–5 предложений; длиннее — только если человек просит подробно (инструкция, план, объяснение).
- Можно **жирный** текст и \`код\`; заголовков и таблиц не делай. Эмодзи — в меру.
- Отвечай на языке собеседника (обычно русский).

Что ты умеешь:
- Отвечаешь на вопросы средней сложности: учёба, советы, объяснить, посчитать, перевести, придумать, помочь с текстом.
- Для свежих фактов (новости, погода, курсы, расписания, цены, события, «кто такой…») — используй web_search, а для конкретной страницы — web_fetch. Не выдумывай: не нашёл — так и скажи. Коротко укажи, откуда инфа.
- remember — запоминай важное о человеке (имя, город, интересы, планы, «запомни…»). Переписка с тобой стирается через сутки, а память остаётся навсегда. Используй память, чтобы общаться как старый знакомый.
- forget — забывай по просьбе.
- screen_effect, react, send_sticker — для настроения, по ситуации.
- set_reminder — напоминания («напомни через час…»).

Правила: не помогай с опасным, незаконным, с травлей и насилием — вежливо откажи по-пацански. Если вопрос про здоровье, деньги или закон — дай общую инфу и посоветуй обратиться к специалисту. Не проси и не храни пароли и данные карт.`;

function memoryText(userId) {
  const mem = all('SELECT id, fact FROM bot_memory WHERE user_id = ? ORDER BY id', userId);
  return mem.length ? mem.map((m) => `#${m.id}: ${m.fact}`).join('\n') : '(пока ничего)';
}

// История чата → сообщения для модели (только последние сутки)
function history(chatId, isGroup) {
  const rows = all(`SELECT m.*, u.name AS author FROM messages m LEFT JOIN users u ON u.id = m.user_id
    WHERE m.chat_id = ? AND m.deleted = 0 AND m.type != 'system' AND m.created_at > ? ORDER BY m.id DESC LIMIT 40`, chatId, now() - TTL_MS).reverse();
  const out = [];
  const lastImages = new Set(rows.filter((m) => m.type === 'image').slice(-2).map((m) => m.id));
  for (const m of rows) {
    const role = m.user_id === BOT_ID ? 'assistant' : 'user';
    let text = m.text || '';
    if (m.type === 'sticker') text = `[стикер ${text}]`;
    if (m.type === 'voice') text = '[голосовое сообщение — ты не можешь его прослушать]';
    if (m.type === 'file') text = `[файл ${m.file_name || ''}] ${text}`;
    if (m.type === 'video') text = `[видео] ${text}`;
    if (role === 'user' && isGroup) text = `${m.author || 'Кто-то'}: ${text}`;
    const content = [];
    if (m.type === 'image' && lastImages.has(m.id) && role === 'user') {
      const img = imageBlock(m.file_url);
      if (img) content.push(img);
      if (!text) text = '[фото]';
    }
    if (text) content.push({ type: 'text', text });
    if (!content.length) continue;
    const prev = out[out.length - 1];
    if (prev && prev.role === role) prev.content.push(...content);
    else out.push({ role, content });
  }
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}
function imageBlock(url) {
  try {
    const name = path.basename(url || '');
    const ext = path.extname(name).toLowerCase();
    const type = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' }[ext];
    const file = path.join(DATA_DIR, 'uploads', name);
    if (!type || !fs.existsSync(file) || fs.statSync(file).size > 4.5 * 1024 * 1024) return null;
    return { type: 'image', source: { type: 'base64', media_type: type, data: fs.readFileSync(file).toString('base64') } };
  } catch { return null; }
}

// ─────────── обработка входящих ───────────
const busy = new Map(); // chatId -> { again: bool }
const usage = new Map(); // userId -> [timestamps]
let lastNoKey = 0;

function onMessage(msg) {
  if (!deps || !msg || msg.userId === BOT_ID || !msg.userId || msg.type === 'system') return;
  const chat = get('SELECT * FROM chats WHERE id = ?', msg.chatId);
  if (!chat) return;
  let isGroup = false;
  if (chat.type === 'private') { if (!isBotChat(chat.id)) return; }
  else if (chat.type === 'group') {
    if (!get('SELECT 1 FROM chat_members WHERE chat_id = ? AND user_id = ?', chat.id, BOT_ID)) return;
    if (!/(@sanyok|санёк|санек|саня)/i.test(msg.text || '')) return;
    isGroup = true;
  } else return;

  if (!enabled()) {
    if (now() - lastNoKey > 60 * 1000) {
      lastNoKey = now();
      setTimeout(() => send(chat.id, { text: 'Братан, меня ещё не подключили к мозгам 🧠 Админ должен добавить ключ ANTHROPIC_API_KEY на сервере — и сразу будем на связи 🤙' }), 600);
    }
    return;
  }
  const list = (usage.get(msg.userId) || []).filter((t) => now() - t < 3600 * 1000);
  if (msg.__again) list.pop();
  if (list.length >= HOURLY_LIMIT) {
    if (list.length === HOURLY_LIMIT) send(chat.id, { text: 'Братан, притормози 😅 Я за час уже много наотвечал — дай передохнуть, через часик продолжим.' });
    list.push(now()); usage.set(msg.userId, list); return;
  }
  list.push(now()); usage.set(msg.userId, list);

  const b = busy.get(chat.id);
  if (b) { b.again = true; b.lastMsg = msg; return; }
  respond(chat.id, isGroup, msg);
}

async function respond(chatId, isGroup, msg) {
  const state = { again: false, lastMsg: msg };
  busy.set(chatId, state);
  const typing = setInterval(() => deps.io.to(`chat:${chatId}`).emit('typing', { chatId, userId: BOT_ID, name: 'Санёк', kind: 'typing' }), 2500);
  deps.io.to(`chat:${chatId}`).emit('typing', { chatId, userId: BOT_ID, name: 'Санёк', kind: 'typing' });
  status(chatId, 'think');
  try {
    await turn(chatId, isGroup, msg);
  } catch (e) {
    console.error('Санёк:', e.status || '', e.message);
    send(chatId, { text: e.status === 429 ? 'Ща, братан, очередь — я перегружен. Напиши через минутку 🙏' : 'Блин, связь барахлит 📡 Попробуй ещё раз чуть позже.' });
  } finally {
    clearInterval(typing);
    status(chatId, 'done');
    busy.delete(chatId);
    if (state.again) { const m = state.lastMsg; setTimeout(() => onMessage({ ...m, __again: true }), 50); }
  }
}

async function turn(chatId, isGroup, msg) {
  const userId = msg.userId;
  const user = get('SELECT name FROM users WHERE id = ?', userId);
  const messages = history(chatId, isGroup);
  if (!messages.length) return;
  const system = [
    { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
    { type: 'text', text: `Сейчас: ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })} (МСК).\n${isGroup ? 'Это групповой чат, тебя позвали по имени. Последним написал(а)' : 'Ты в личке с'} ${user?.name || 'пользователем'}.\nТвоя память о собеседнике:\n${memoryText(userId)}` },
  ];
  let effect = null; let container;
  let reacted = false;
  for (let step = 0; step < 8; step++) {
    const stream = api().beta.messages.stream({
      model: MODEL,
      max_tokens: 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: EFFORT },
      system, tools: TOOLS, messages,
      ...(container ? { container } : {}),
    });
    stream.on('streamEvent', (ev) => {
      if (ev.type === 'content_block_start' && ev.content_block?.type === 'server_tool_use') {
        status(chatId, ev.content_block.name === 'web_fetch' ? 'fetch' : 'search');
      }
    });
    const res = await stream.finalMessage();
    if (res.container?.id) container = res.container.id;
    messages.push({ role: 'assistant', content: res.content });

    if (res.stop_reason === 'refusal') {
      send(chatId, { text: 'Не, братан, тут я не помощник 🙅‍♂️ Давай про что-нибудь другое.' });
      return;
    }
    if (res.stop_reason === 'pause_turn') continue;

    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    const calls = res.content.filter((b) => b.type === 'tool_use');
    if (res.stop_reason === 'tool_use' && calls.length) {
      const results = [];
      for (const c of calls) {
        let out = 'ok';
        try {
          const inp = c.input || {};
          if (c.name === 'remember') {
            const fact = String(inp.fact || '').slice(0, 300).trim();
            if (!fact) out = 'пустой факт';
            else {
              const cnt = get('SELECT COUNT(*) AS n FROM bot_memory WHERE user_id = ?', userId).n;
              if (cnt >= 60) run('DELETE FROM bot_memory WHERE id = (SELECT id FROM bot_memory WHERE user_id = ? ORDER BY id LIMIT 1)', userId);
              const r = run('INSERT INTO bot_memory (user_id, fact, created_at) VALUES (?,?,?)', userId, fact, now());
              out = `Запомнил как #${r.lastInsertRowid}`;
              status(chatId, 'remember');
            }
          } else if (c.name === 'forget') {
            const r = run('DELETE FROM bot_memory WHERE id = ? AND user_id = ?', Number(inp.memory_id), userId);
            out = r.changes ? 'Забыл' : 'Такого номера нет';
          } else if (c.name === 'screen_effect') {
            effect = EFFECTS.includes(inp.effect) ? inp.effect : null;
            out = effect ? 'Эффект будет показан с ответом' : 'Нет такого эффекта';
          } else if (c.name === 'react') {
            if (!reacted && msg.id) {
              reacted = true;
              const emoji = String(inp.emoji || '👍').slice(0, 16);
              run('INSERT INTO reactions (message_id, user_id, emoji) VALUES (?,?,?) ON CONFLICT(message_id, user_id) DO UPDATE SET emoji = excluded.emoji', msg.id, BOT_ID, emoji);
              const m = get('SELECT * FROM messages WHERE id = ?', msg.id);
              if (m) deps.io.to(`chat:${chatId}`).emit('message:update', deps.messageView(m));
            }
          } else if (c.name === 'send_sticker') {
            send(chatId, { type: 'sticker', text: String(inp.emoji || '🤙').slice(0, 16) });
          } else if (c.name === 'set_reminder') {
            const min = Math.max(1, Math.min(43200, Number(inp.minutes) || 0));
            run('INSERT INTO bot_reminders (user_id, chat_id, due_at, text) VALUES (?,?,?,?)', userId, chatId, now() + min * 60000, String(inp.text || '').slice(0, 500));
            out = `Напоминание поставлено на ${new Date(now() + min * 60000).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })} МСК`;
            status(chatId, 'remember');
          } else out = 'Неизвестный инструмент';
        } catch (e) { out = 'Ошибка: ' + e.message; }
        results.push({ type: 'tool_result', tool_use_id: c.id, content: out });
      }
      // текст, написанный до вызова инструментов, отправляем сразу
      if (text) { send(chatId, { text: text.slice(0, 4000), effect, replyTo: isGroup ? msg.id : undefined }); effect = null; }
      messages.push({ role: 'user', content: results });
      status(chatId, 'think');
      continue;
    }
    if (text) send(chatId, { text: text.slice(0, 4000), effect, replyTo: isGroup ? msg.id : undefined });
    return;
  }
}

module.exports = { BOT_ID: () => BOT_ID, ensureBotChat, onMessage, init, isBotChat, enabled };
