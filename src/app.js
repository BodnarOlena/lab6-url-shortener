// Налаштування застосунку Express: middleware і маршрути.
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { db } = require('./db');
const { api, follow } = require('./links');
const { errorHandler } = require('./errors');

// Специфікацію читаємо з openapi.yaml один раз під час запуску сервера,
// тому Swagger UI завжди показує той самий файл, що лежить у репозиторії.
const specPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiDocument = YAML.parse(fs.readFileSync(specPath, 'utf8'));

const app = express();

app.use(express.json());

// Інтерактивна документація
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

// Перевірка стану: сервер живий і може виконати запит до бази.
app.get('/health', async (req, res) => {
  try {
    await db.one('SELECT 1 AS ok');
    res.json({ status: 'ok', database: 'up' });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'down' });
  }
});

// API керування посиланнями
app.use('/api/links', api);

// Перехід за коротким посиланням. Реєструється ПІСЛЯ /docs, /health і /api,
// щоб ці шляхи не сприймалися як короткі коди.
app.get('/:code', follow);

// Будь-який інший шлях: 404 у тому самому форматі помилки
app.use((req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: `Шлях ${req.method} ${req.path} не існує` });
});

// Обробник помилок — завжди останній
app.use(errorHandler);

module.exports = app;
