import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";

import { getMe, type AuthUser } from "../auth/auth-client";
import { organizerKeys } from "../../api/queryKeys";
import { fetchOrganizerEvents } from "./organizer-api";

export function OrganizerPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");

  const { data: events, isPending, isError } = useQuery({
    queryKey: organizerKeys.all,
    queryFn: fetchOrganizerEvents,
  });

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const profile = await getMe();

        if (!active) return;

        if (!profile) {
          navigate("/login", { replace: true });
          return;
        }

        setUser(profile);
      } catch {
        if (active) {
          setError("Не вдалося завантажити профіль.");
        }
      }
    }

    void loadUser();

    return () => {
      active = false;
    };
  }, [navigate]);

  if (user && user.role !== "ORGANIZER" && user.role !== "ADMIN") {
    // Відмова лише за кабінетом — користувачі можуть оглянути список і вийти.
    return (
      <main className="page">
        <h1>Кабінет організатора</h1>
        <p role="alert">Цей кабінет доступний організаторам та адміністраторам.</p>
        <p>
          <Link to="/me">До профілю</Link>
        </p>
      </main>
    );
  }

  const list = events ?? [];

  return (
    <main className="page">
      <header className="page__header">
        <h1>Кабінет організатора</h1>
        <p className="page__subtitle">{user ? `Email: ${user.email}` : "Перевіряємо доступ…"}</p>
      </header>

      {error && <p role="alert">{error}</p>}

      {isPending && <p>Завантажуємо події…</p>}
      {isError && <p role="alert">Не вдалося завантажити події організатора.</p>}

      <ul className="event-list">
        {list.map((event) => (
          <li key={event.id}>
            <Link to={`/organizer/events/${event.id}`}>{event.title}</Link>
            {" — "}
            {event.venue.city}, {new Date(event.startsAt).toLocaleString("uk-UA")}
            {" · "}
            {event.availableSeats} місць
          </li>
        ))}
        {!isPending && !isError && list.length === 0 && (
          <li>У вас ще немає подій. Створіть першу за кнопкою «Додати подію».</li>
        )}
      </ul>

      <p>
        <Link to="/organizer/events/new" className="button-link">
          Додати подію
        </Link>
      </p>

      <p>
        <Link to="/me">До профілю</Link>
      </p>
    </main>
  );
}
