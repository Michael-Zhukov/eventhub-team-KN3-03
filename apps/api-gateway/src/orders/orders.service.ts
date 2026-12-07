import { Inject, Injectable } from "@nestjs/common";
import type {
  CreateOrderBody,
  Order,
} from "@eventhub/contracts";

import { env } from "../config/env";
import { IdempotencyKeyReused } from "../common/problem/domain-errors";
import {
  OrdersRepository,
  type OrderRow,
} from "./orders.repository";

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    eventId: row.eventId,
    eventTitle: row.event.title,
    status: row.status,
    total: {
      amount: row.totalCents,
      currency: "UAH",
    },
    holdExpiresAt: row.holdExpiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((item) => ({
      seatId: item.seatId,
      rowLabel: item.seat.rowLabel,
      number: item.seat.number,
      price: {
        amount: item.priceCents,
        currency: "UAH",
      },
    })),
  };
}

@Injectable()
export class OrdersService {
  constructor(
    @Inject(OrdersRepository)
    private readonly repo: OrdersRepository,
  ) {}

  private replay(
    row: OrderRow,
    userId: string,
    body: CreateOrderBody,
  ): Order {
    const original = row.items
      .map((item) => item.seatId)
      .sort();

    const requested = [...body.seatIds].sort();

    if (
      row.userId !== userId ||
      row.eventId !== body.eventId ||
      JSON.stringify(original) !== JSON.stringify(requested)
    ) {
      throw new IdempotencyKeyReused();
    }

    return toOrder(row);
  }

  async create(
    userId: string,
    body: CreateOrderBody,
    key?: string,
  ): Promise<{ order: Order; replayed: boolean }> {
    if (key) {
      const known = await this.repo.findByIdempotencyKey(key);

      if (known) {
        return {
          order: this.replay(known, userId, body),
          replayed: true,
        };
      }
    }

    try {
      const row = await this.repo.createWithHold({
        userId,
        eventId: body.eventId,
        seatIds: body.seatIds,
        holdMinutes: env.ORDER_HOLD_MINUTES,
        idempotencyKey: key ?? null,
      });

      return {
        order: toOrder(row),
        replayed: false,
      };
    } catch (error) {
      if (key) {
        const known = await this.repo.findByIdempotencyKey(key);

        if (known) {
          return {
            order: this.replay(known, userId, body),
            replayed: true,
          };
        }
      }

      throw error;
    }
  }

  async list(userId: string): Promise<Order[]> {
    const rows = await this.repo.list(userId);
    return rows.map(toOrder);
  }

  async getOne(
    orderId: string,
    userId: string,
  ): Promise<Order> {
    return toOrder(
      await this.repo.getOne(orderId, userId),
    );
  }

  async cancel(
    orderId: string,
    userId: string,
  ): Promise<Order> {
    return toOrder(
      await this.repo.cancel(orderId, userId),
    );
  }
}
