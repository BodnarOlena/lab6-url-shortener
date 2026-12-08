// Єдиний формат помилок для всіх операцій: { "error": "КОД", "message": "текст" }.

// Власний клас помилки: зберігає код стану HTTP і машинний код помилки.
class ApiError extends Error {
  constructor(status, error, message) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

const badRequest = (message) => new ApiError(400, 'VALIDATION_ERROR', message);
const notFound = (code) => new ApiError(404, 'NOT_FOUND', `Посилання '${code}' не знайдено`);
const aliasTaken = (alias) => new ApiError(409, 'ALIAS_TAKEN', `Код '${alias}' уже зайнятий`);

// Обробник помилок Express: має 4 параметри і реєструється останнім.
// Express 5 сам передає сюди помилки з async-обробників.
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.error, message: err.message });
  }
  // express.json() не зміг розібрати тіло (наприклад, зайва кома в JSON)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Тіло запиту не є коректним JSON',
    });
  }
  console.error(err);
  res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Внутрішня помилка сервера' });
}

module.exports = { ApiError, badRequest, notFound, aliasTaken, errorHandler };
