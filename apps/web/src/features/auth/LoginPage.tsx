
import { useState, type FormEvent } from "react";
import { login } from "./auth-client";

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  "/errors/oauth-state-mismatch": "Сесія входу недійсна. Спробуйте ще раз.",
  "/errors/oauth-email-not-verified": "Google-акаунт не підтверджує пошту.",
  "/errors/account-exists-with-password":
    "Ця пошта вже зареєстрована з паролем.",
  "/errors/google-not-configured":
    "Вхід через Google не налаштовано на сервері.",
  "/errors/oauth-callback-failed":
    "Не вдалося входити через Google. Спробуйте ще раз.",
};

function readOauthError(): string | null {
  const code = new URLSearchParams(window.location.search).get("oauthError");
  return code ? (OAUTH_ERROR_MESSAGES[code] ?? code) : null;
}

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(readOauthError());
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      window.location.assign("/me");
    } catch {
      setError("Не вдалося увійти. Перевірте email і пароль.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Вхід до акаунта</p>
      </header>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="login-email">Електронна пошта</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="login-password">Пароль</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Входимо..." : "Увійти"}
        </button>
      </form>

      {/* Вхід через Google — перехід браузера на accounts.google.com (потім на /me). */}
      <p className="login-form__social">
        <a href="/api/auth/google" className="button-link">
          Увійти через Google
        </a>
      </p>

      <p>
        <a href="/">Повернутися до каталогу подій</a>
      </p>
    </main>
  );
}
