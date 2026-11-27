import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getMe, type AuthUser } from "../auth/auth-client";
import { eventKeys, organizerKeys } from "../../api/queryKeys";
import { useQueryClient } from "@tanstack/react-query";

import { createOrganizerEvent, fetchOrganizerEvents, updateOrganizerEvent } from "./organizer-api";

export function EventEditPage({ eventId }: { eventId?: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const isEdit = Boolean(eventId);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [venueId, setVenueId] = useState("");
  const [minPriceAmount, setMinPriceAmount] = useState("");
  const [availableSeats, setAvailableSeats] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const profile = await getMe();

        if (!active) return;

        if (!profile) {
          navigate("/login", { replace: true });
          return;
        }

        setUser(profile);

        if (!isEdit) {
          setLoading(false);
          return;
        }

        const events = await fetchOrganizerEvents();
        const event = events.find((item) => item.id === eventId);

        if (!event) {
          navigate("/organizer", { replace: true });
          return;
        }

        setTitle(event.title);
        setDescription(event.description ?? "");
        setStartsAt(event.startsAt);
        setVenueId(event.venue.id);
        setMinPriceAmount(String(event.minPrice.amount));
        setAvailableSeats(String(event.availableSeats));
      } catch {
        if (active) {
          setError("Не вдалося завантажити подію.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [eventId, isEdit, navigate]);

  if (user && user.role !== "ORGANIZER" && user.role !== "ADMIN") {
    return (
      <main className="page">
        <h1>{isEdit ? "Редагування події" : "Створення події"}</h1>
        <p role="alert">Цей кабінет доступний організаторам та адміністраторам.</p>
        <p>
          <a href="/organizer">До кабінету організатора</a>
        </p>
      </main>
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const data = {
      title: title.trim(),
      description: description.trim() || undefined,
      // datetime-local дає "2026-11-25T14:00" — перетворюємо в ISO
      startsAt: new Date(startsAt).toISOString(),
      venueId: venueId.trim(),
      minPriceAmount: Number(minPriceAmount),
      availableSeats: Number(availableSeats),
    };

    try {
      if (isEdit && eventId) {
        await updateOrganizerEvent(eventId, data);
      } else {
        await createOrganizerEvent(data);
      }

      await queryClient.invalidateQueries({ queryKey: organizerKeys.all });
      await queryClient.invalidateQueries({ queryKey: eventKeys.all });

      navigate("/organizer");
    } catch {
      setSaving(false);
      setError("Не вдалося зберегти подію.");
    }
  }

  if (loading) {
    return <main className="page">Завантажуємо форму…</main>;
  }

  return (
    <main className="page">
      <h1>{isEdit ? "Редагувати подію" : "Створити подію"}</h1>

      {error && <p role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="form">
        <div>
          <label htmlFor="event-title">Назва</label>
          <input
            id="event-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="event-description">Опис</label>
          <textarea
            id="event-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="event-starts-at">Дата і час початку</label>
          <input
            id="event-starts-at"
            type="datetime-local"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="event-venue">Місце (ID місця)</label>
          <input
            id="event-venue"
            value={venueId}
            onChange={(event) => setVenueId(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="event-min-price">Мінімальна ціна (копійки)</label>
          <input
            id="event-min-price"
            type="number"
            min="0"
            step="1"
            value={minPriceAmount}
            onChange={(event) => setMinPriceAmount(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="event-currency">Валюта</label>
          <input id="event-currency" value="UAH" readOnly />
        </div>

        <div>
          <label htmlFor="event-available-seats">Кількість місць</label>
          <input
            id="event-available-seats"
            type="number"
            min="0"
            step="1"
            value={availableSeats}
            onChange={(event) => setAvailableSeats(event.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? "Зберігаємо…" : isEdit ? "Зберегти подію" : "Створити подію"}
        </button>
      </form>

      <p>
        <a href="/organizer">До кабінету організатора</a>
      </p>
    </main>
  );
}
