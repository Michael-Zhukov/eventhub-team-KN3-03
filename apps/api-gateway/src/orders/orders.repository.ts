import { Inject, Injectable } from "@nestjs/common";
import {
  OrderStatus,
  SeatStatus,
  type Prisma,
} from "../../generated/prisma/client";

import { PrismaService } from "../prisma.service";
import {
  EventNotFound,
  SeatsUnavailable,
  OrderNotFound,
  OrderStateConflict,
} from "../common/problem/domain-errors";

const ORDER_INCLUDE = {
  event: true,
  items: { include: { seat: true } },
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

type Tx = Prisma.TransactionClient;

export type CreateOrderInput = {
  userId: string;
  eventId: string;
  seatIds: string[];
  holdMinutes: number;
  idempotencyKey: string | null;
};

@Injectable()
export class OrdersRepository {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  async createWithHold(
    input: CreateOrderInput,
  ): Promise<OrderRow> {
    const seatIds = [...input.seatIds].sort();

    return this.prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const holdExpiresAt = new Date(
          now.getTime() + input.holdMinutes * 60_000,
        );

        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { id: true },
        });

        if (!event) {
          throw new EventNotFound(input.eventId);
        }

        await this.releaseExpired(tx, now, {
          eventId: input.eventId,
        });

        // Атомарне резервування місць.
        const held = await tx.seat.updateMany({
          where: {
            id: { in: seatIds },
            eventId: input.eventId,
            status: SeatStatus.FREE,
          },
          data: {
            status: SeatStatus.HELD,
            holdExpiresAt,
          },
        });

        if (held.count !== seatIds.length) {
          throw new SeatsUnavailable(seatIds);
        }

        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
          select: {
            id: true,
            priceCents: true,
          },
        });

        const totalCents = seats.reduce(
          (sum, seat) => sum + seat.priceCents,
          0,
        );

        await tx.event.update({
          where: { id: input.eventId },
          data: {
            availableSeats: {
              decrement: seatIds.length,
            },
          },
        });

        return tx.order.create({
          data: {
            userId: input.userId,
            eventId: input.eventId,
            status: OrderStatus.PENDING,
            totalCents,
            holdExpiresAt,
            idempotencyKey: input.idempotencyKey,
            items: {
              create: seats.map((seat) => ({
                seatId: seat.id,
                priceCents: seat.priceCents,
              })),
            },
          },
          include: ORDER_INCLUDE,
        });
      },
      { timeout: 10_000, maxWait: 5_000 },
    );
  }

  async findByIdempotencyKey(key: string): Promise<OrderRow | null> {
    return this.prisma.order.findUnique({
      where: { idempotencyKey: key },
      include: ORDER_INCLUDE,
    });
  }

  async list(userId: string): Promise<OrderRow[]> {
    return this.prisma.order.findMany({
      where: { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    });
  }

  async getOne(
    orderId: string,
    userId: string,
  ): Promise<OrderRow> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: ORDER_INCLUDE,
    });

    if (!order) throw new OrderNotFound(orderId);

    return order;
  }

  async cancel(
    orderId: string,
    userId: string,
  ): Promise<OrderRow> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        include: ORDER_INCLUDE,
      });

      if (!order) throw new OrderNotFound(orderId);

      const moved = await tx.order.updateMany({
        where: {
          id: orderId,
          userId,
          status: OrderStatus.PENDING,
        },
        data: { status: OrderStatus.CANCELLED },
      });

      if (moved.count === 0) {
        const fresh = await tx.order.findUnique({
          where: { id: orderId },
          select: { status: true },
        });

        throw new OrderStateConflict(
          fresh?.status ?? order.status,
        );
      }

      await this.releaseSeats(
        tx,
        order.eventId,
        order.items.map((item) => item.seatId),
      );

      await tx.orderItem.updateMany({
        where: {
          orderId,
          active: true,
        },
        data: {
          active: false,
        },
      });

      return tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: ORDER_INCLUDE,
      });
    });
  }

  private async releaseSeats(
    db: Tx,
    eventId: string,
    seatIds: string[],
  ): Promise<void> {
    if (seatIds.length === 0) return;

    const released = await db.seat.updateMany({
      where: {
        id: { in: [...seatIds].sort() },
        eventId,
        status: SeatStatus.HELD,
      },
      data: {
        status: SeatStatus.FREE,
        holdExpiresAt: null,
      },
    });

    if (released.count > 0) {
      await db.event.update({
        where: { id: eventId },
        data: {
          availableSeats: {
            increment: released.count,
          },
        },
      });
    }
  }

  private async releaseExpired(
    db: Tx,
    now: Date,
    scope: {
      eventId?: string;
      batch?: number;
    } = {},
  ): Promise<number> {
    const stale = await db.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        holdExpiresAt: { lt: now },
        ...(scope.eventId
          ? { eventId: scope.eventId }
          : {}),
      },
      take: scope.batch ?? 100,
      orderBy: { holdExpiresAt: "asc" },
      include: {
        items: { select: { seatId: true } },
      },
    });

    let expired = 0;

    for (const order of stale) {
      const moved = await db.order.updateMany({
        where: {
          id: order.id,
          status: OrderStatus.PENDING,
        },
        data: { status: OrderStatus.EXPIRED },
      });

      if (moved.count === 0) continue;

      await this.releaseSeats(
        db,
        order.eventId,
        order.items.map((item) => item.seatId),
      );

      await db.orderItem.updateMany({
        where: {
          orderId: order.id,
          active: true,
        },
        data: {
          active: false,
        },
      });

      expired += 1;
    }

    return expired;
  }

  async expireHolds(batch: number): Promise<number> {
    return this.prisma.$transaction(
      (tx) => this.releaseExpired(
        tx,
        new Date(),
        { batch },
      ),
      { timeout: 10_000, maxWait: 5_000 },
    );
  }
}
