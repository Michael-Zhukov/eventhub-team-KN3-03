import type { Seat } from "@eventhub/contracts";

type Props = {
  seats: Seat[];
  selected: string[];
  conflicts: string[];
  onToggle: (id: string) => void;
};

export function SeatMap({
  seats,
  selected,
  conflicts,
  onToggle,
}: Props) {
  const rows = [...new Set(
    seats.map(seat => seat.rowLabel),
  )];

  return (
    <section className="seat-map">
      <div className="seat-stage">СЦЕНА</div>

      {rows.map(row => (
        <div className="seat-row" key={row}>
          <span className="seat-row-label">{row}</span>

          {seats
            .filter(seat => seat.rowLabel === row)
            .map(seat => (
              <button
                key={seat.id}
                type="button"
                disabled={!seat.available}
                aria-pressed={selected.includes(seat.id)}
                title={
                  `${seat.rowLabel}-${seat.number}: ` +
                  `${(seat.price.amount / 100).toFixed(2)} грн`
                }
                className={[
                  "seat",
                  !seat.available ? "seat--taken" : "",
                  selected.includes(seat.id)
                    ? "seat--selected"
                    : "",
                  conflicts.includes(seat.id)
                    ? "seat--conflict"
                    : "",
                ].join(" ")}
                onClick={() => onToggle(seat.id)}
              >
                {seat.number}
              </button>
            ))}
        </div>
      ))}

      <div className="seat-legend">
        <span>🟩 Вільне</span>
        <span>🟦 Обране</span>
        <span>⬜ Зайняте</span>
        <span>🟥 Конфлікт</span>
      </div>
    </section>
  );
}