import { useEffect, useState, type ReactNode } from "react";
import { getMe, type AuthUser } from "../auth/auth-client";

export type RequireRoleProps = {
  allowedRoles: string[];
  fallback: ReactNode;
  children: ReactNode;
};

/**
 * Відгук на маршрути організатора (ADR + методичка крок 6, крок 6.1).
 *
 * Доступ перевіряється на клієнті лише як «открити або закрити екран»:
 * наприклад, перенаправити на /login. Реальний захист завжди на сервері.
 */
export function RequireRole({
  allowedRoles,
  fallback,
  children,
}: RequireRoleProps) {
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    async function check() {
      try {
        const user: AuthUser | null = await getMe();

        if (!active) return;

        setAuthorized(
          user !== null && allowedRoles.includes(user.role),
        );

        if (user === null || !allowedRoles.includes(user.role)) {
          window.location.replace("/login");
        }
      } catch {
        if (active) {
          window.location.replace("/login");
        }
      }
    }

    void check();

    return () => {
      active = false;
    };
  }, [allowedRoles]);

  if (!authorized) {
    return fallback;
  }

  return children;
}
