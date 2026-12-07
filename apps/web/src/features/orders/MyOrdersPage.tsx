import { useQuery } from "@tanstack/react-query";

import { fetchOrders } from "./orders-api";
import { orderKeys } from "../../api/queryKeys";

export function MyOrdersPage() {
  const query = useQuery({
    queryKey: orderKeys.list(),
    queryFn: fetchOrders,
  });

  return (
    <main className="page">
      <nav>
        <a href="/">Усі події</a>
        {" | "}
        <a href="/me">Мій профіль</a>
      </nav>

      <h1>Мої замовлення</h1>

      {query.isPending && <p>Завантаження...</p>}

      {query.isError && (
        <p role="alert">{query.error.message}</p>
      )}

      {query.data?.length === 0 && (
        <p>Замовлень поки немає.</p>
      )}

      <div className="orders-list">
        {query.data?.map(order => (
          <article className="order-card" key={order.id}>
            <h2>
              <a href={`/orders/${order.id}`}>
                {order.eventTitle || "Замовлення"}
              </a>
            </h2>

            <p>Статус: {order.status}</p>
            <p>Місць: {order.items.length}</p>
            <p>
              Сума: {(order.total.amount / 100).toFixed(2)} грн
            </p>
            <p>
              {new Date(order.createdAt).toLocaleString("uk-UA")}
            </p>

            <a href={`/orders/${order.id}`}>
              Детальніше
            </a>
          </article>
        ))}
      </div>
    </main>
  );
}