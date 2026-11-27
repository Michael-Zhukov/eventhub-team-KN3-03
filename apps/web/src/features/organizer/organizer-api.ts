import type { EventDto } from "../../api/queries";

// Серверна схема createEventRequest (packages/contracts/src/schemas.ts) —
// власник створюється з токена, organizerId в тілі не передається.
export interface OrganizerEventFormData {
  title: string;
  description?: string;
  startsAt: string;
  venueId: string;
  minPriceAmount: number;
  currency?: string;
  availableSeats: number;
}

const BASE_URL = "/api/organizer/events";

function okOrThrow(response: Response): void {
  if (!response.ok) {
    throw new Error("Не вдалося взаємодіяти з подіями організатора");
  }
}

export async function fetchOrganizerEvents(): Promise<EventDto[]> {
  const response = await fetch(BASE_URL);

  okOrThrow(response);

  return (await response.json()) as EventDto[];
}

export async function findOrganizerEvent(
  eventId: string,
  events: EventDto[],
): Promise<EventDto | undefined> {
  return events.find((event) => event.id === eventId);
}

export async function createOrganizerEvent(
  data: OrganizerEventFormData,
): Promise<EventDto> {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      description: data.description || undefined,
    }),
  });

  okOrThrow(response);

  return (await response.json()) as EventDto;
}

export async function updateOrganizerEvent(
  eventId: string,
  data: OrganizerEventFormData,
): Promise<{ success: boolean }> {
  const response = await fetch(`${BASE_URL}/${eventId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...data,
      description: data.description || undefined,
    }),
  });

  okOrThrow(response);

  return (await response.json()) as { success: boolean };
}
