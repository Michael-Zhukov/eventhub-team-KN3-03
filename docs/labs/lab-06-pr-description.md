# Pull Request — лабораторна № 6: Авторизація (власник подій, Google-вхід)

## Склад команди та ролі

| Людина (email)        | Роль       |
|-----------------------|------------|
| organizer@example.com | ORGANIZER  |
| organizer2@example.com| ORGANIZER  |
| admin@example.com     | ADMIN      |
| student@example.com   | USER       |

## Що змінено

1. **Третій рівень власності у WHERE (ADR-006).** Перевірка власника події
   перенесена прямо в `WHERE` запиту на оновлення (`updateMany` з умовою
   `organizerId`); чужа подія для бази просто не існує — відповідь `404`.
2. **Власник подій — з токена.** `scopeFor` і `create` використовують
   `user.sub` (JWT), а не `user.id` — поля, яких немає в токені.
3. **`POST /organizer/events`.** Створення події з власником з токена
   (`organizer: { connect: { id: user.sub } }`); контракт `createEventRequest`.
4. **Вхід через Google (ADR-007).** `GET /auth/google` — потік з `PKCE`,
   `state`, `nonce` (кука `oauthFlow`, SameSite=Lax); `GET /auth/google/callback` —
   обмін коду, `verifyIdToken` з `audience`; `loginWithGoogle` за парою
   «провайдер + sub».
5. **Кабінет організатора на фронтенді.** `/organizer`, `/organizer/events/new`,
   `/organizer/events/:id` — список подій і форма створення/редагування.
6. **Посилання на ADR-006 та ADR-007.**

## Вивід тесту нападника (крок 4)

```
$ TOKEN=$(curl -s -X POST http://127.0.0.1:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"organizer@example.com","password":"eventhub-demo-2026"}' | jq -r .accessToken)

# Організатор 1 намагається змінити чужу подію
$ curl.exe -i -X PATCH http://127.0.0.1:3000/organizer/events/018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea8 \
    -H "Authorization: Bearer $ORG1" -H "Content-Type: application/json" \
    -d '{"title":"Захоплено"}'

→ 404 Not Found        ← очікується

# Власник — може
$ curl.exe -i -X PATCH http://127.0.0.1:3000/organizer/events/018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea8 \
    -H "Authorization: Bearer $ORG2" -H "Content-Type: application/json" \
    -d '{"title":"Новорічний гала-концерт (оновлено)"}'

→ 200 OK, success: true ← очікується
```

Чужа подія → **404**, власна → **200**: чужий запис для бази не існує.

## Примітки

- ADR-006: `docs/adr/0006-tretij-roven-vlasnisti-v-where.md`
- ADR-007: `docs/adr/0007-vhod-cherez-google-pidc-pkce.md`
