# Как поднять сайт (EventHub): backend + frontend

## 1. База даних (PostgreSQL)

На цьому комп'ютері PostgreSQL вже працює (системний сервіс, :5432), тому
`docker compose up -d db` пише "address already in use" — треба її не запускати.
Якщо потрібен ізольований контейнер: тільки в тому випадку.

```bash
# Перевірка:
psql -h localhost -U postgres -d eventhub -c "\dt"   # існуючі БД: psql -l

# При необхідності застосувати міграції і сид-дані:
pnpm --filter @eventhub/api-gateway db:generate
pnpm --filter @eventhub/api-gateway db:reset       # або: prisma migrate deploy
```

## 2. Налаштування `.env` бекенду

```bash
cp apps/api-gateway/.env.example apps/api-gateway/.env
```

Потім відредагуйте `apps/api-gateway/.env`:
- `JWT_ACCESS_SECRET` — будь-який довільний рядок (для зручності: `openssl rand -hex 32`);
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI=http://localhost:5173/api/auth/google/callback` — при потребі (для Google-входу);
- `DATABASE_URL` — якщо не те саме, що у прикладі.

## 3. Міграції і сид-дані

```bash
pnpm --filter @eventhub/api-gateway db:generate   # створить Prisma-клієнт (якщо не є)
pnpm --filter @eventhub/api-gateway db:reset      # migrate reset + db seed
```

Після сидів будуть: 4 користувачі (student@example.com, organizer@example.com, organizer2@example.com, admin@example.com) і події.

## 4. Backend (api-gateway)

```bash
pnpm --filter @eventhub/api-gateway dev   # http://localhost:3000
```

## 5. Frontend (web)

```bash
pnpm --filter @eventhub/web dev           # http://localhost:5173
```

Відкривайте каталог: http://localhost:5173/, вхід: http://localhost:5173/login

## Перший запуск одною командою (після редагування .env)

```bash
docker compose up -d db && cp apps/api-gateway/.env.example apps/api-gateway/.env \
  && pnpm --filter @eventhub/api-gateway db:generate && pnpm --filter @eventhub/api-gateway db:reset \
  && pnpm --filter @eventhub/api-gateway dev & pnpm --filter @eventhub/web dev
```
