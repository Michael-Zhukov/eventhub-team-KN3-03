import { z } from "zod";

const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Очікується ідентифікатор у форматі UUID",
  );

export const listEventsQuery = z.object({
  city: z.string().trim().min(1).optional(),
  from: z.string().date().optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListEventsQuery = z.infer<typeof listEventsQuery>;

export const eventIdParam = z.object({
  eventId: uuidLike,
});

export type EventIdParam = z.infer<typeof eventIdParam>;
export const registerRequest = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(128),
});

export type RegisterRequest = z.infer<typeof registerRequest>;

export const loginRequest = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10).max(128),
});

export type LoginRequest = z.infer<typeof loginRequest>;

export const createEventRequest = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  startsAt: z.string().datetime(),
  venueId: uuidLike,
  minPriceAmount: z.number().int().min(0),
  currency: z.literal("UAH").optional(),
  availableSeats: z.number().int().min(0),
});

export type CreateEventRequest = z.infer<typeof createEventRequest>;

// Замовлення (тиждень 7)

export const createOrderBody = z.object({
  eventId: uuidLike,
  seatIds: z
    .array(uuidLike)
    .min(1, "Оберіть хоча б одне місце")
    .max(10, "Не більше десяти місць за раз")
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Одне й те саме місце вказано двічі",
    }),
});

export type CreateOrderBody = z.infer<typeof createOrderBody>;

export const orderIdParam = z.object({
  orderId: uuidLike,
});

export type OrderIdParam = z.infer<typeof orderIdParam>;

export const idempotencyKey = z.string().trim().min(8).max(200);
