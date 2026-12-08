# Сервіс скорочення посилань (лабораторна робота № 6)

Сервіс перетворює довгу адресу на коротку (`http://localhost:8080/aB3xK9`) і
перенаправляє на оригінальну сторінку, рахуючи кожен перехід.
Express.js 5 + PostgreSQL (pg-promise) у Docker, API описане в `openapi.yaml`.

## Запуск з нуля

Потрібні Docker Desktop і Git.

```bash
git clone <адреса-репозиторію>
cd lab6-url-shortener
copy .env.sample .env
# відкрийте .env і змініть POSTGRES_PASSWORD
docker compose up --build
```

| Адреса | Що там |
|---|---|
| http://localhost:8080/docs | Swagger UI |
| http://localhost:8080/health | Перевірка стану сервера і бази |
| http://localhost:8080/api/links | API посилань |
| http://localhost:8080/{code} | Перехід за коротким посиланням |

## Зупинка

```bash
docker compose down            # дані залишаються в томі pgdata
docker compose down --volumes  # видалити разом із даними
```