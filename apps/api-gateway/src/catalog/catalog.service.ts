import { randomUUID } from "node:crypto";

import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { ModuleRef } from "@nestjs/core";
import type { CreateEventRequest, Event, EventPage, ListEventsQuery } from "@eventhub/contracts";

import { EventNotFound } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma.service";
import { Role, type Prisma } from "../../generated/prisma/client";
import { decodeCursor, encodeCursor } from "./cursor";
import { EventRepository } from "./event.repository";
import { SeatRepository } from "./seat.repository";
import type { SeatMap } from "@eventhub/contracts";

/** Те, що сервіс використовує з користувача: власник подій — з токена (sub). */
type AuthContextUser = {
  role: Role;
  sub: string;
};

@Injectable()
export class CatalogService implements OnModuleInit {
  private prisma!: PrismaService;

  constructor(
    @Inject(EventRepository)
    private readonly repo: EventRepository,
    @Inject(SeatRepository)
    private readonly seatRepo: SeatRepository,
    private readonly moduleRef: ModuleRef,
  ) {}

  onModuleInit() {
    this.prisma = this.moduleRef.get(PrismaService, { strict: false });
  }

  private scopeFor(user: AuthContextUser) {
    return user.role === "ADMIN" ? {} : { organizerId: user.sub };
  }

  async listOrganizerEvents(user: AuthContextUser): Promise<Event[]> {
    const scope = this.scopeFor(user);

    const rows = await this.prisma.event.findMany({
      where: scope,
      include: {
        venue: true,
      },
      orderBy: [
        { startsAt: "asc" },
        { id: "asc" },
      ],
    });

    return rows.map((row) => this.mapToPublicEvent(row));
  }

  private mapToPublicEvent(row: {
    id: string;
    title: string;
    description: string | null;
    startsAt: Date;
    venue: { id: string; name: string; city: string };
    minPriceAmount: number;
    availableSeats: number;
  }): Event {
    return {
      id: row.id,
      title: row.title,
      ...(row.description !== null ? { description: row.description } : {}),
      startsAt: row.startsAt.toISOString(),
      venue: {
        id: row.venue.id,
        name: row.venue.name,
        city: row.venue.city,
      },
      minPrice: {
        amount: row.minPriceAmount,
        currency: "UAH",
      },
      availableSeats: row.availableSeats,
    };
  }

  async updateOrganizerEvent(eventId: string, user: AuthContextUser, data: Record<string, unknown>): Promise<{ success: boolean }> {
    // Перевірка власника прямо у WHERE запиту на оновлення (ADR-006):
    // чужа подія для бази не існує, тому результат — просто 0 рядків і 404.
    const isAdmin = user.role === "ADMIN";
    const { id: _id, venueId: _venueId, organizerId: _organizerId, ...updateData } = data;

    const { count } = await this.prisma.event.updateMany({
      where: isAdmin
        ? { id: eventId }
        : { id: eventId, organizerId: user.sub },
      data: updateData as Prisma.EventUpdateManyMutationInput,
    });

    if (count === 0) {
      throw new EventNotFound(eventId);
    }

    return { success: true };
  }

  async createOrganizerEvent(user: AuthContextUser, data: CreateEventRequest): Promise<Event> {
    // Власник — з токена, не з тіла запиту (ADR-006, п. 6.4).
    const { venueId, ...eventData } = data;

    const created = await this.prisma.event.create({
      data: {
        id: randomUUID(),
        ...eventData,
        venue: { connect: { id: venueId } },
        organizer: { connect: { id: user.sub } },
      },
    });

    const row = await this.repo.byId(created.id);

    if (!row) {
      throw new EventNotFound(created.id);
    }

    return row;
  }

  async list(query: ListEventsQuery): Promise<EventPage> {
    const after = query.cursor ? decodeCursor(query.cursor) : undefined;

    const rows = await this.repo.find({
      city: query.city,
      from: query.from,
      after,
      limit: query.limit,
    });

    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const last = items.at(-1);

    return {
      items,
      nextCursor: hasMore && last ? encodeCursor(last) : null,
    };
  }

  async seatMap(eventId: string): Promise<SeatMap> {
    return this.seatRepo.seatMap(eventId);
  }

  async getOne(eventId: string): Promise<Event> {
    const event = await this.repo.byId(eventId);

    if (!event) {
      throw new EventNotFound(eventId);
    }

    return event;
  }
}




