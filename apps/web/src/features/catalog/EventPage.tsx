import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ApiError,
  fetchEvent,
  fetchSeatMap,
  createOrder,
} from "../orders/orders-api";

import { SeatMap } from "../orders/SeatMap";

import {
  eventKeys,
  eventDetailKey,
  seatKeys,
  orderKeys,
} from "../../api/queryKeys";

export function EventPage({ eventId }: { eventId: string }) {
  const client = useQueryClient();

  const [selected, setSelected] = useState<string[]>([]);
  const [conflicts, setConflicts] = useState<string[]>([]);

  const event = useQuery({
    queryKey: eventDetailKey(eventId),
    queryFn: () => fetchEvent(eventId),
  });

  const map = useQuery({
    queryKey: seatKeys.map(eventId),
    queryFn: () => fetchSeatMap(eventId),
  });

  const order = useMutation({
    mutationFn: (key: string) =>
      createOrder({ eventId, seatIds: selected }, key),

    onSuccess: async (created) => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: seatKeys.map(eventId),
        }),
        client.invalidateQueries({
          queryKey: eventKeys.all,
        }),
        client.invalidateQueries({
          queryKey: orderKeys.all,
        }),
      ]);

      window.location.href = `/orders/${created.id}`;
    },

    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        const ids = error.problem.seatIds ?? [];

        setConflicts(ids);
        setSelected(previous =>
          previous.filter(id => !ids.includes(id)),
        );

        void map.refetch();
      }
    },
  });

  function toggle(id: string) {
    setSelected(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : previous.length < 10
          ? [...previous, id]
          : previous,
    );
  }

  if (event.isPending || map.isPending) {
    return <p>Завантаження...</p>;
  }

  if (event.isError || map.isError) {
    return <p role="alert">Не вдалося завантажити подію.</p>;
  }

  const total = map.data.seats
    .filter(seat => selected.includes(seat.id))
    .reduce((sum, seat) => sum + seat.price.amount, 0);

  return (
    <main className="page">
      <nav>
        <a href="/">Усі події</a>
        {" | "}
        <a href="/orders">Мої замовлення</a>
      </nav>

      <h1>{event.data.title}</h1>
      <p>{event.data.description}</p>
      <p>Місто: {event.data.venue.city}</p>
      <p>Вільних місць: {event.data.availableSeats}</p>

      <h2>Оберіть місця</h2>

      <SeatMap
        seats={map.data.seats}
        selected={selected}
        conflicts={conflicts}
        onToggle={toggle}
      />

      <section className="order-summary">
        <p>Обрано місць: {selected.length}</p>
        <p>Загальна вартість: {(total / 100).toFixed(2)} грн</p>

        <button
          disabled={!selected.length || order.isPending}
          onClick={() => order.mutate(crypto.randomUUID())}
        >
          {order.isPending ? "Резервування..." : "Замовити"}
        </button>

        {order.isError && (
          <p role="alert">
            {order.error.message}
            {order.error instanceof ApiError &&
              order.error.status === 401 && (
                <> — <a href="/login">Увійти</a></>
              )}
          </p>
        )}
      </section>
    </main>
  );
}