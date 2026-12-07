import { execFileSync } from "node:child_process";

const API = "http://localhost:3000";
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const CONCURRENCY = 50;

function sql(query: string): string {
  return execFileSync(
    "docker",
    [
      "exec", "eventhub-db", "psql",
      "-U", "postgres", "-d", "eventhub",
      "-At", "-c", query,
    ],
    { encoding: "utf8" },
  ).trim();
}

async function main() {
  const login = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "student@example.com",
      password: "eventhub-demo-2026",
    }),
  });

  if (!login.ok) {
    throw new Error(await login.text());
  }

  const { accessToken } = await login.json();

  const map = await fetch(
    `${API}/events/${EVENT_ID}/seats`,
  ).then(r => r.json());

  const seat = map.seats.find(
    (s: { available: boolean }) => s.available,
  );

  if (!seat) throw new Error("No available seats");

  const before = Number(sql(
    `SELECT "availableSeats" FROM "Event"
     WHERE id = '${EVENT_ID}'`,
  ));

  const body = JSON.stringify({
    eventId: EVENT_ID,
    seatIds: [seat.id],
  });

  console.log("Event:", EVENT_ID);
  console.log("Seat:", seat.rowLabel, seat.number);
  console.log("Seat ID:", seat.id);
  console.log("Concurrency:", CONCURRENCY);

  const started = Date.now();

  // TODO 1: паралельне надсилання запитів.
  const statuses = await Promise.all(
    Array.from({ length: CONCURRENCY }, () =>
      fetch(`${API}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body,
      })
        .then(async r => {
          await r.text();
          return r.status;
        })
        .catch(() => 0),
    ),
  );

  // TODO 2: підрахунок кодів відповідей.
  const counts = new Map<number, number>();

  for (const status of statuses) {
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }

  console.log("\nHTTP status distribution:");

  for (const [status, count] of [...counts].sort(
    (a, b) => a[0] - b[0],
  )) {
    console.log(`  ${status}: ${count}`);
  }

  console.log("Duration:", Date.now() - started, "ms");

  const seatStatus = sql(
    `SELECT status FROM "Seat"
     WHERE id = '${seat.id}'`,
  );

  const items = Number(sql(
    `SELECT COUNT(*) FROM "OrderItem"
     WHERE "seatId" = '${seat.id}' AND "active" = true`,
  ));

  const after = Number(sql(
    `SELECT "availableSeats" FROM "Event"
     WHERE id = '${EVENT_ID}'`,
  ));

  const actualFree = Number(sql(
    `SELECT COUNT(*) FROM "Seat"
     WHERE "eventId" = '${EVENT_ID}'
     AND status = 'FREE'`,
  ));

  const errors = statuses.filter(
    s => s >= 500 || s === 0,
  ).length;

  const checks: [string, boolean][] = [
    ["Exactly one HTTP 201", counts.get(201) === 1],
    ["Exactly 49 HTTP 409", counts.get(409) === 49],
    ["No server or network errors", errors === 0],
    ["Seat status HELD", seatStatus === "HELD"],
    ["Exactly one OrderItem", items === 1],
    ["Counter decreased by one", before - after === 1],
    ["Counter matches FREE seats", after === actualFree],
  ];

  console.log("\nDatabase verification:");
  console.log("Seat status:", seatStatus);
  console.log("Order items:", items);
  console.log("Available before:", before);
  console.log("Available after:", after);
  console.log("Actual FREE seats:", actualFree);

  console.log("\nChecks:");

  for (const [label, passed] of checks) {
    console.log(`${passed ? "PASS" : "FAIL"}: ${label}`);
  }

  const passed = checks.every(([, ok]) => ok);

  console.log("\nTEST:", passed ? "PASSED" : "FAILED");

  if (!passed) process.exitCode = 1;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});