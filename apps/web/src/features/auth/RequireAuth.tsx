import { useEffect, useState, type ReactNode } from "react";
import { getMe } from "./auth-client";

export function RequireAuth({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<
    "loading" | "authorized" | "unauthorized"
  >("loading");

  useEffect(() => {
    let active = true;

    getMe()
      .then(user => {
        if (active) {
          setStatus(user ? "authorized" : "unauthorized");
        }
      })
      .catch(() => {
        if (active) setStatus("unauthorized");
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === "loading") {
    return <p>Перевірка авторизації...</p>;
  }

  if (status === "unauthorized") {
    return (
      <main className="page">
        <h1>Необхідна авторизація</h1>
        <p>Для перегляду замовлень увійдіть до акаунта.</p>
        <a href="/login">Увійти</a>
      </main>
    );
  }

  return <>{children}</>;
}