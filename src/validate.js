// Перевірка вхідних даних і генерація коротких кодів.
const crypto = require('node:crypto');
const { badRequest } = require('./errors');

const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;
const RESERVED_CODES = ['api', 'docs', 'health'];
const MAX_URL_LENGTH = 2048;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const GENERATED_LENGTH = 6;

// Випадковий код із 6 символів base62: 62^6 ≈ 56,8 млрд варіантів.
// crypto.randomInt дає криптографічно стійкі числа, тому коди не можна вгадати по черзі.
function generateCode() {
  let code = '';
  for (let i = 0; i < GENERATED_LENGTH; i++) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

// Тіло має бути JSON-об'єктом. Без заголовка Content-Type: application/json
// express.json() не розбирає тіло, і req.body буде undefined.
function requireObject(body) {
  if (body === undefined || body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тіло запиту має бути JSON-об\'єктом із заголовком Content-Type: application/json');
  }
}

// Клієнт може передати лише дозволені поля; code, clicks, createdAt тощо формує сервер.
function rejectUnknownFields(body, allowed) {
  const extra = Object.keys(body).filter((key) => !allowed.includes(key));
  if (extra.length > 0) {
    throw badRequest(`Недопустимі поля: ${extra.join(', ')}`);
  }
}

// Приймаємо лише абсолютні адреси http/https: javascript:, data:, file: тощо відкидаємо.
function validateUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest("Поле 'url' обов'язкове і має бути рядком");
  }
  if (value.length > MAX_URL_LENGTH) {
    throw badRequest(`Поле 'url' довше за ${MAX_URL_LENGTH} символів`);
  }
  let parsed;
  try {
    parsed = new URL(value.trim());
  } catch {
    throw badRequest("Поле 'url' має бути абсолютною адресою http або https");
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw badRequest("Поле 'url' має бути абсолютною адресою http або https");
  }
  return parsed.href;
}

function validateAlias(value) {
  if (typeof value !== 'string' || !CODE_PATTERN.test(value)) {
    throw badRequest("Поле 'alias' має містити 3–32 символи: латинські літери, цифри, _ або -");
  }
  if (RESERVED_CODES.includes(value.toLowerCase())) {
    throw badRequest(`Код '${value}' зарезервований`);
  }
  return value;
}

function validateCreate(body) {
  requireObject(body);
  rejectUnknownFields(body, ['url', 'alias']);
  return {
    url: validateUrl(body.url),
    alias: body.alias === undefined ? null : validateAlias(body.alias),
  };
}

function validateUpdate(body) {
  requireObject(body);
  rejectUnknownFields(body, ['url']);
  return { url: validateUrl(body.url) };
}

module.exports = { CODE_PATTERN, generateCode, validateCreate, validateUpdate };
