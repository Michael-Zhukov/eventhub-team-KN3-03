import type {
  Event,
  SeatMap,
  Order,
  CreateOrderRequest,
} from "@eventhub/contracts";

import {
  getAccessToken,
  refreshAccessToken,
} from "../auth/auth-client";

const API =
  import.meta.env.VITE_API_URL || "http://localhost:3000";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: {
      title?: string;
      detail?: string;
      seatIds?: string[];
    },
  ) {
    super(problem.detail || problem.title || "Помилка API");
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (auth) {
    const token =
      getAccessToken() || await refreshAccessToken();

    if (!token) {
      throw new ApiError(401, {
        title: "Необхідно увійти",
      });
    }

    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetch(`${API}${path}`, {
    ...options,
    headers,
  });

  if (auth && response.status === 401) {
    const token = await refreshAccessToken();

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);

      response = await fetch(`${API}${path}`, {
        ...options,
        headers,
      });
    }
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => ({
      title: "Помилка запиту",
    }));

    throw new ApiError(response.status, problem);
  }

  return response.json() as Promise<T>;
}

export function fetchEvent(eventId: string): Promise<Event> {
  return request(`/events/${eventId}`);
}

export function fetchSeatMap(eventId: string): Promise<SeatMap> {
  return request(`/events/${eventId}/seats`);
}

export function createOrder(
  body: CreateOrderRequest,
  key: string,
): Promise<Order> {
  return request("/orders", {
    method: "POST",
    headers: {
      "Idempotency-Key": key,
    },
    body: JSON.stringify(body),
  }, true);
}

export function fetchOrders(): Promise<Order[]> {
  return request("/orders", {}, true);
}

export function fetchOrder(orderId: string): Promise<Order> {
  return request(`/orders/${orderId}`, {}, true);
}

export function cancelOrder(orderId: string): Promise<Order> {
  return request(`/orders/${orderId}/cancel`, {
    method: "POST",
  }, true);
}