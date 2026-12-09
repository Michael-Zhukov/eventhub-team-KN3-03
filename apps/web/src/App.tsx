import { EventPage } from "./features/catalog/EventPage";
import { OrderPage } from "./features/orders/OrderPage";
import { MyOrdersPage } from "./features/orders/MyOrdersPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { useEffect, useState } from "react";
import { OrganizerPage } from "./features/organizer/OrganizerPage";
import { EventEditPage } from "./features/organizer/EventEditPage";
import { EventList } from "./features/catalog/EventList";
import { LoginPage } from "./features/auth/LoginPage";
import { MePage } from "./features/auth/MePage";
import { getMe, type AuthUser } from "./features/auth/auth-client";

const ORGANIZER_PREFIX = "/organizer/events/";

function useAppUser(): AuthUser | null {
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const profile = await getMe();
        if (active) setUser(profile);
      } catch {
        if (active) setUser(null);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  return user;
}

function OrganizerAccessDenied() {
  return (
    <main className="page">
      <h1>Кабінет організатора</h1>
      <p role="alert">Цей кабінет доступний організаторам та адміністраторам.</p>
      <p>
        <a href="/me">До профілю</a>
      </p>
    </main>
  );
}

export function App() {
  const path = window.location.pathname;
  const user = useAppUser();

  const canOpenOrganizer = user !== null && (user.role === "ORGANIZER" || user.role === "ADMIN");

  if (path === "/orders") {
    return (
      <RequireAuth>
        <MyOrdersPage />
      </RequireAuth>
    );
  }

  if (path.startsWith("/orders/")) {
    const orderId = path.slice("/orders/".length);

    return (
      <RequireAuth>
        <OrderPage orderId={orderId} />
      </RequireAuth>
    );
  }

  if (path.startsWith("/events/")) {
    const eventId = path.slice("/events/".length);

    return <EventPage eventId={eventId} />;
  }

  if (path === "/login") {
    return <LoginPage />;
  }

  if (path === "/me") {
    return <MePage />;
  }

  if (path === "/organizer") {
    return <OrganizerPage />;
  }

  if (path.startsWith(ORGANIZER_PREFIX) && path !== ORGANIZER_PREFIX) {
    if (!canOpenOrganizer) {
      return <OrganizerAccessDenied />;
    }

    const eventId = path.slice(ORGANIZER_PREFIX.length);

    if (eventId === "new") {
      return <EventEditPage />;
    }

    if (eventId) {
      return <EventEditPage eventId={eventId} />;
    }
  }

  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Квитки на події</p>

        <nav aria-label="Навігація">
          <a href="/login">Увійти</a>
          {" | "}
          {canOpenOrganizer && (
            <>
              <a href="/organizer">Кабінет організатора</a>
              {" | "}
            </>
          )}
          <a href="/me">Мій профіль</a>
          {" | "}
          <a href="/orders">Мої замовлення</a>
        </nav>
      </header>

      <EventList />
    </main>
  );
}
