// Постоянное хранение для хостингов с временным диском (бесплатный Render).
// Рабочая база — SQLite на диске, а её копия и все загруженные файлы хранятся в Postgres (DATABASE_URL):
//  • при запуске сервер восстанавливает базу и файлы из Postgres;
//  • после изменений снимок базы сохраняется в Postgres (не чаще раза в SAVE_SECONDS);
//  • при остановке/перезапуске сохраняется финальный снимок;
//  • каждый загруженный файл сразу пишется в Postgres.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const URL = process.env.DATABASE_URL;
const enabled = !!URL;
let pool = null;

function getPool() {
  if (!pool) {
    const { Pool } = require('pg');
    const local = /localhost|127\.0\.0\.1|@[a-z0-9-]+(:\d+)?\//i.test(URL) && !/\.(com|net|io|tech|cloud)/.test(URL);
    pool = new Pool({ connectionString: URL, max: 4, ssl: local ? false : { rejectUnauthorized: false } });
    pool.on('error', (e) => console.error('Postgres:', e.message));
  }
  return pool;
}

async function init() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS nms_snapshot (id INT PRIMARY KEY, data BYTEA NOT NULL, size INT, saved_at TIMESTAMPTZ DEFAULT now());
    CREATE TABLE IF NOT EXISTS nms_files (name TEXT PRIMARY KEY, data BYTEA NOT NULL, size INT, created_at TIMESTAMPTZ DEFAULT now());`);
}

// Вызывается до открытия SQLite
async function restore(dataDir) {
  if (!enabled) return;
  for (let i = 1; ; i++) {
    try { await init(); break; }
    catch (e) {
      if (i >= 10) throw e;
      console.log(`Postgres недоступен (${e.message}), повтор ${i}/10…`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  const { rows } = await getPool().query('SELECT data, saved_at FROM nms_snapshot WHERE id = 1');
  if (!rows.length) { console.log('Postgres подключён: сохранённых данных пока нет, начинаем с чистой базы'); return; }
  const file = path.join(dataDir, 'nms.db');
  for (const f of [file, `${file}-wal`, `${file}-shm`]) fs.rmSync(f, { force: true });
  const buf = zlib.gunzipSync(rows[0].data);
  fs.writeFileSync(file, buf);
  console.log(`База восстановлена из Postgres: ${(buf.length / 1024).toFixed(0)} КБ, снимок от ${rows[0].saved_at.toISOString()}`);
}

// ─── снимки ───
let db = null, dataDir = null, dirty = false, saving = null, timer = null;
const SAVE_MS = Number(process.env.SAVE_SECONDS || 15) * 1000;

function attach(database, dir) {
  db = database; dataDir = dir;
  if (!enabled) return;
  timer = setInterval(() => { if (dirty) save().catch(() => {}); }, SAVE_MS);
  timer.unref();
  const shutdown = async (sig) => {
    console.log(`${sig}: сохраняю данные перед остановкой…`);
    try { await save(true); } catch (e) { console.error('Не удалось сохранить:', e.message); }
    process.exit(0);
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

function markDirty() { dirty = true; }

async function save(force) {
  if (!enabled || !db) return;
  if (saving) { await saving; if (!dirty && !force) return; }
  saving = (async () => {
    dirty = false;
    const tmp = path.join(dataDir, `snap-${process.pid}.db`);
    fs.rmSync(tmp, { force: true });
    try {
      db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
      const raw = fs.readFileSync(tmp);
      const gz = zlib.gzipSync(raw, { level: 6 });
      await getPool().query(
        `INSERT INTO nms_snapshot (id, data, size, saved_at) VALUES (1, $1, $2, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, size = EXCLUDED.size, saved_at = now()`, [gz, raw.length]);
    } catch (e) { dirty = true; console.error('Снимок базы не сохранён:', e.message); throw e; }
    finally { fs.rmSync(tmp, { force: true }); }
  })();
  try { await saving; } finally { saving = null; }
}

// ─── файлы ───
async function saveFile(name, buf) {
  if (!enabled) return;
  await getPool().query('INSERT INTO nms_files (name, data, size) VALUES ($1, $2, $3) ON CONFLICT (name) DO NOTHING', [name, buf, buf.length]);
}
async function loadFile(name) {
  if (!enabled) return null;
  const { rows } = await getPool().query('SELECT data FROM nms_files WHERE name = $1', [name]);
  return rows.length ? rows[0].data : null;
}

module.exports = { enabled, restore, attach, markDirty, save, saveFile, loadFile };
