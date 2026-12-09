import type { CatalogFilters } from "./queries";

export const eventKeys = {
  all: ["events"] as const,
  lists: () => [...eventKeys.all, "list"] as const,
  list: (filters: CatalogFilters) => [...eventKeys.lists(), filters] as const,
};

export const organizerKeys = {
  all: ["organizer", "events"] as const,
};

export const seatKeys = {
  map: (eventId: string) =>
    ["seats", eventId] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  list: () => ["orders", "list"] as const,
  detail: (orderId: string) =>
    ["orders", "detail", orderId] as const,
};

export const eventDetailKey = (eventId: string) =>
  ["events", "detail", eventId] as const;
