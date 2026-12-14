/**
 * One seat in the seat map.
 * status: "available" | "selected" | "booked"
 */
export default function Seat({ seat, status, onSelect, disabled }) {
  const label = `Seat ${seat.seatNumber}, ${status}`;
  return (
    <button
      type="button"
      className={`seat seat-${status}`}
      onClick={() => onSelect(seat)}
      disabled={status === "booked" || disabled}
      aria-label={label}
      aria-pressed={status === "selected"}
      title={label}
    >
      <span className="seat-num">{seat.seatNumber.slice(1)}</span>
    </button>
  );
}
