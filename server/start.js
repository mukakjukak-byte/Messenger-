// Точка входа: сначала восстанавливаем данные из Postgres (если задан DATABASE_URL), потом запускаем сервер
const persist = require('./persist');
const DATA_DIR = process.env.DATA_DIR || require('path').join(__dirname, '..', 'data');
require('fs').mkdirSync(DATA_DIR, { recursive: true });

persist.restore(DATA_DIR)
  .then(() => require('./index'))
  .catch((e) => { console.error('Не удалось восстановить данные из Postgres:', e.message); process.exit(1); });
