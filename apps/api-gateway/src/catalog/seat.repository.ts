import { Inject, Injectable } from "@nestjs/common";
import type { SeatMap } from "@eventhub/contracts";

import { PrismaService } from "../prisma.service";
import { EventNotFound } from "../common/problem/domain-errors";
import { availableSeatWhere } from "../common/seats/seat-availability";

@Injectable()
export class SeatRepository {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  async seatMap(eventId: string): Promise<SeatMap> {
    const now = new Date();

    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true },
    });

    if (!event) throw new EventNotFound(eventId);

    const seats = await this.prisma.seat.findMany({
      where: { eventId },
      orderBy: [
        { rowLabel: "asc" },
        { number: "asc" },
      ],
    });

    const available = await this.prisma.seat.findMany({
      where: {
        eventId,
        ...availableSeatWhere(now),
      },
      select: { id: true },
    });

    const availableIds = new Set(
      available.map((seat) => seat.id),
    );

    return {
      eventId,
      seats: seats.map((seat) => ({
        id: seat.id,
        rowLabel: seat.rowLabel,
        number: seat.number,
        price: {
          amount: seat.priceCents,
          currency: "UAH",
        },
        available: availableIds.has(seat.id),
      })),
    };
  }
}
