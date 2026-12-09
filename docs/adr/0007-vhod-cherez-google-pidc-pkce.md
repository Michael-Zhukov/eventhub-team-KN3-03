# ADR-007: Вхід через Google — OIDC, PKCE, state і nonce

## Статус

Прийнято · 2026-11-25

## Контекст

Користувачів потрібно входити без пароля — колонка `passwordHash` у `User`
необов'язкова, і для Google-користувачів пароля не взагалі. Без OpenID Connect
клацання в Google не стають увійденням: треба перевірити, хто ви, і отримати
унікальний ідентифікатор, який Google дає назавжди (`sub`).

Специфікація деталізує: три рівні перевірки все ще актуальні, `404` для
чужих подій (ADR-006), `WHERE`-перевірка власника (ADR-006), прив'язувати
акаунти строго з підтвердженою поштою.

## Розглянуті варіанти

### Варіант A. `POST /auth/google` з `id_token` (Google Identity Services, JS SDK)

- Плюси:
  * менше коду — бібліотека `google-auth-library` є в залежностях;
  * бібліотека перевіряє підпис, видавця і термін дії `id_token`.
- Мінуси:
  * `id_token` знову треба зв'язувати з конкретним запитом — немає `state` і
    `nonce` у потоці на сервері;
  * вхід можна спровокувати будь-яким запитом клієнта — відкривається можливість
    підміни токена (хоча клієнт наш сам відправляє `id_token`, ризик
    у архітектурі все одно буде).

### Варіант B. Повний OAuth2 Authorization Code flow з PKCE, `state` і `nonce`

- Плюси:
  * сервер приймає код у `GET /auth/google/callback` — потік повертається на
    свою сторінку, браузер добре знає цю URL;
  * `state` захищає від login CSRF; `nonce` — від використання старого `id_token`;
    `verifier`/`challenge` — від перехоплення коду по дорозі до токенів;
  * повністю серверний потік — клієнт бачить сторінку згоди Google і сторінку
    «Скасувати»;
  * токени Google не зберігаються у нас — сервер одразу обмінює код на
    ідентифікатор і створює свою пару токенів.
- Мінуси:
  * більше коду: зберігання стану у кукі, рефакторинг.

## Рішення

Варіант B — повний Authorization Code flow з PKCE, `state` і `nonce`.

- Стан потоку (`state`, `nonce`, `verifier`) генерується криптографічно
  (`randomBytes`) і зберігається в кукі `oauthFlow` безпосередньо бібліотекою
  `cookie-parser`/`res.cookie` — `httpOnly: true`, `sameSite: "lax"`,
  `path: "/auth"`, `maxAge: 10 min` (`Secure` лише в production).
  `Lax`, а не `Strict`: повернення з accounts.google.com — GET-перехід, і при
  `Strict` браузер куку не надсилає, тоді потік «сесія недійсна» завжди.
- `challenge = base64url(sha256(verifier))`, `code_challenge_method=S256`.
- Користувач «Увійти через Google» → `GET /auth/google` → 302 на
  `https://accounts.google.com/o/oauth2/v2/auth` з `client_id`, `redirect_uri`,
  `response_type=code`, `scope=openid email profile`, `prompt=select_account`.
- `GET /auth/google/callback?code&state` (Google повертає на `http://localhost:5173/api/auth/google/callback`;
  Vite пересилає запит на бекенд): куку `oauthFlow` перевіряємо `state` та
  куку одразу прибираємо; `error` означає користувача натиснув «Скасувати».
- Обмін коду: `client.getToken({ code, codeVerifier })`, потім
  `verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID })` — `audience` обов'язковий.
  `claims.nonce` має збігтися з нашою `nonce`.
- Власник обчислюється з `claims.sub` (пара «провайдер + sub» — `OAuthAccount`),
  а не з пошти.
- Потрібен `email_verified === true` і реєстрація подібного правила:
  * акаунт з поштою і `passwordHash == null` і без підтвердженої пошти →
    автоматичне прив'язування;
  * акаунт з поштою, і є `passwordHash` (зареєстрований паролем), але без
    підтвердження пошти → відмова: «пошта вже зареєстрована»;
  * новий користувач → створення без пароля (`emailVerified = true`,
    `passwordHash = null`).

## Наслідки

**Позитивні**

* потік повертається на власну сторінку, і «Скасувати» реально щось робить;
* `state` страхує від login CSRF, `nonce` — від використання старого `id_token`;
* без `audience` підійшов би `id_token`, виданий іншому сайту — це реальна
  історична вразливість, ми її закриваємо;
* токени Google не зберігаються — менше секретів у наших куках і логах;
* користувач Google впізнається за `sub` — стабільно навіть якщо користувач
  змінить пошту в Google (`sub` — ніколи);
* автоматичне прив'язування безпечно за правилом `email_verified` з обох боків.

**Негативні й компроміси**

* `Google Cloud Console` і `GOOGLE_REDIRECT_URI` мусять збігатися символ у
  символ — типова помилка `redirect_uri_mismatch`, і ми не можемо її
  виправляти в коді;
* режим Testing у консолі Google треба заповнити: без Test users власна
  пошта не допустить вхід;
* `id_token` ми не зберігаємо — втрата зв'язку з конкретним клієнтом, але
  ми зберігаємо лише «хто це» (`OAuthAccount`), що вистачає для наших
  перевірок;
* ручне написання OIDC-клієнта перевіряється правилом «стан потоку — в кукі»;

## Посилання

* `apps/api-gateway/src/auth/google-oauth.ts`
* `apps/api-gateway/src/auth/auth.service.ts` — `loginWithGoogle`
* `docs/labs/lab-06-metodychka.md` — крок 5 («Вхід через Google»)
* `docs/adr/0006-tretij-roven-vlasnisti-v-where.md`
