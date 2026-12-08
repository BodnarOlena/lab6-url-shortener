// Маршрути ресурсу /api/links і перехід за коротким посиланням /{code}.
const express = require('express');
const { db } = require('./db');
const { notFound, aliasTaken } = require('./errors');
const { CODE_PATTERN, generateCode, validateCreate, validateUpdate } = require('./validate');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
const UNIQUE_VIOLATION = '23505'; // код помилки PostgreSQL для порушення UNIQUE
const MAX_GENERATE_ATTEMPTS = 5;

// Рядок таблиці (snake_case) -> об'єкт Link зі специфікації (camelCase).
// Поле id внутрішнє і назовні не віддається.
function toLink(row) {
  return {
    code: row.code,
    shortUrl: `${BASE_URL}/${row.code}`,
    url: row.url,
    clicks: row.clicks,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const COLUMNS = 'code, url, clicks, created_at, updated_at';

// ---------- API: /api/links ----------
const api = express.Router();

// GET /api/links — перелік усіх посилань
api.get('/', async (req, res) => {
  const rows = await db.any(`SELECT ${COLUMNS} FROM links ORDER BY created_at DESC, id DESC`);
  res.json(rows.map(toLink));
});

// POST /api/links — створити посилання
api.post('/', async (req, res) => {
  const { url, alias } = validateCreate(req.body);

  const insert = (code) =>
    db.one(`INSERT INTO links (code, url) VALUES ($1, $2) RETURNING ${COLUMNS}`, [code, url]);

  let row;
  if (alias) {
    try {
      row = await insert(alias);
    } catch (err) {
      if (err.code === UNIQUE_VIOLATION) throw aliasTaken(alias);
      throw err;
    }
  } else {
    // Згенерований код може збігтися з існуючим: тоді пробуємо новий (до 5 разів).
    for (let attempt = 1; !row; attempt++) {
      try {
        row = await insert(generateCode());
      } catch (err) {
        if (err.code !== UNIQUE_VIOLATION || attempt >= MAX_GENERATE_ATTEMPTS) throw err;
      }
    }
  }

  res.status(201).location(`/api/links/${row.code}`).json(toLink(row));
});

// GET /api/links/{code} — інформація про одне посилання
api.get('/:code', async (req, res) => {
  const row = await db.oneOrNone(`SELECT ${COLUMNS} FROM links WHERE code = $1`, [req.params.code]);
  if (!row) throw notFound(req.params.code);
  res.json(toLink(row));
});

// PATCH /api/links/{code} — змінити оригінальну адресу
api.patch('/:code', async (req, res) => {
  const { url } = validateUpdate(req.body);
  const row = await db.oneOrNone(
    `UPDATE links SET url = $2, updated_at = now() WHERE code = $1 RETURNING ${COLUMNS}`,
    [req.params.code, url],
  );
  if (!row) throw notFound(req.params.code);
  res.json(toLink(row));
});

// DELETE /api/links/{code} — видалити посилання
api.delete('/:code', async (req, res) => {
  const result = await db.result('DELETE FROM links WHERE code = $1', [req.params.code]);
  if (result.rowCount === 0) throw notFound(req.params.code);
  res.status(204).end();
});

// ---------- Перехід: GET /{code} ----------
// Один атомарний UPDATE і збільшує лічильник, і повертає адресу,
// тому одночасні переходи не губляться.
async function follow(req, res) {
  const { code } = req.params;
  if (!CODE_PATTERN.test(code)) throw notFound(code);
  const row = await db.oneOrNone(
    'UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING url',
    [code],
  );
  if (!row) throw notFound(code);
  res.set('Cache-Control', 'no-store');
  res.redirect(302, row.url);
}

module.exports = { api, follow };
