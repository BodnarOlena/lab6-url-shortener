require('dotenv').config();

const app = require('./app');

const PORT = Number(process.env.PORT) || 8080;

app.listen(PORT, () => {
  console.log(`Сервер працює на http://localhost:${PORT}`);
});