import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { Order } from "@eventhub/contracts";

import { fetchOrder, cancelOrder } from "./orders-api";
import { useCountdown } from "../../hooks/useCountdown";

import { orderKeys, eventKeys, seatKeys } from "../../api/queryKeys";

function OrderCountdown({ deadline }: { deadline: string }) {
  const seconds = useCountdown(deadline);

  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return (
    <p className="order-timer">
      {seconds > 0
        ? `Залишилось: ${minutes}:${String(rest).padStart(2, "0")}`
        : "Час резервування вичерпано"}
    </p>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const client = useQueryClient();

  const cancel = useMutation({
    mutationFn: () => cancelOrder(order.id),

    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({
          queryKey: orderKeys.all,
        }),
        client.invalidateQueries({
          queryKey: eventKeys.all,
        }),
        client.invalidateQueries({
          queryKey: seatKeys.map(order.eventId),
        }),
      ]);
    },
  });

  return (
    <>
      <h1>Замовлення</h1>
      <p>Номер: {order.id}</p>
      <h2>{order.eventTitle}</h2>

      <p>
        Статус: <strong>{order.status}</strong>
      </p>

      {order.status === "PENDING" && <OrderCountdown deadline={order.holdExpiresAt} />}

      <h2>Місця</h2>

      <ul>
        {order.items.map((item) => (
          <li key={item.seatId}>
            Ряд {item.rowLabel}, місце {item.number}
            {" — "}
            {(item.price.amount / 100).toFixed(2)} грн
          </li>
        ))}
      </ul>

      <h3>
        {order.status === "PENDING" ? "До сплати" : "Вартість замовлення"}:{" "}
        {(order.total.amount / 100).toFixed(2)} грн
      </h3>

      {(order.status === "CANCELLED" || order.status === "EXPIRED") && <p>Оплата не потрібна.</p>}

      {order.status === "PENDING" && (
        <button disabled={cancel.isPending} onClick={() => cancel.mutate()}>
          Скасувати замовлення
        </button>
      )}

      {cancel.isError && <p role="alert">{cancel.error.message}</p>}
    </>
  );
}

export function OrderPage({ orderId }: { orderId: string }) {
  const query = useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => fetchOrder(orderId),
    refetchInterval: 10000,
  });

  return (
    <main className="page">
      <nav>
        <a href="/">Усі події</a>
        {" | "}
        <a href="/orders">Мої замовлення</a>
      </nav>

      {query.isPending && <p>Завантаження...</p>}

      {query.isError && <p role="alert">{query.error.message}</p>}

      {query.data && <OrderDetails order={query.data} />}
    </main>
  );
}
