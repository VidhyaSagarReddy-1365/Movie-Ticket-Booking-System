import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import StateMessage from "../components/StateMessage";
import Toast from "../components/Toast";
import { ConfirmModal } from "../components/Modal";
import { getMyBookings, cancelBooking } from "../services/bookingService";
import { getErrorMessage } from "../services/api";
import { formatDate, formatTime, formatPrice } from "../utils/format";
import "../styles/booking.css";

const FILTERS = ["ALL", "CONFIRMED", "CANCELLED"];

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [toCancel, setToCancel] = useState(null); // booking waiting for confirmation
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const loadBookings = useCallback(() => {
    return getMyBookings()
      .then(setBookings)
      .catch((err) => setError(getErrorMessage(err, "Could not load your bookings.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking(toCancel.id);
      setToast({ message: `Booking #${toCancel.id} cancelled. Seat ${toCancel.seatNumber} is free again.`, type: "success" });
      setToCancel(null);
      await loadBookings(); // refresh the list from the server
    } catch (err) {
      setToast({ message: getErrorMessage(err, "Could not cancel the booking."), type: "error" });
    } finally {
      setCancelling(false);
    }
  };

  const closeToast = useCallback(() => setToast((t) => ({ ...t, message: "" })), []);
  const visible = bookings.filter((b) => filter === "ALL" || b.status === filter);

  return (
    <div className="container">
      <header className="page-header">
        <span className="eyebrow">Your tickets</span>
        <h1 className="page-title">My <span>Bookings</span></h1>
        <p className="page-subtitle">All your shows in one place.</p>
      </header>

      {!loading && !error && bookings.length > 0 && (
        <div className="chip-row" role="group" aria-label="Filter bookings" style={{ marginBottom: 22 }}>
          {FILTERS.map((f) => (
            <button key={f} className={`filter-chip ${filter === f ? "active" : ""}`} onClick={() => setFilter(f)} aria-pressed={filter === f}>
              {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="booking-list" aria-busy="true">
          {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
        </div>
      ) : error ? (
        <StateMessage icon="📡" title="Couldn't load bookings" text={error}
          action={<button className="btn btn-outline" onClick={() => { setLoading(true); setError(""); loadBookings(); }}>Try again</button>} />
      ) : bookings.length === 0 ? (
        <StateMessage icon="🎟️" title="No bookings yet" text="Your tickets will show up here once you book a show."
          action={<Link to="/movies" className="btn btn-primary">Find a movie</Link>} />
      ) : visible.length === 0 ? (
        <StateMessage icon="🔎" title="Nothing here" text={`You have no ${filter.toLowerCase()} bookings.`} />
      ) : (
        <div className="booking-list">
          {visible.map((b, i) => {
            const cancelled = b.status === "CANCELLED";
            const [from, to] = b.posterGradient || ["#2b1d0e", "#7a1f2b"];
            return (
              <article key={b.id} className={`booking-item ${cancelled ? "cancelled" : ""}`} style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="booking-poster" style={{ background: `linear-gradient(160deg, ${from}, ${to})` }} aria-hidden="true">
                  {b.posterEmoji || "🎬"}
                </div>
                <div className="booking-body">
                  <span className={`badge ${cancelled ? "badge-danger" : "badge-success"}`}>{b.status}</span>
                  <h3>{b.movieTitle}</h3>
                  <div className="booking-meta">
                    <span>🏛️ {b.theatreName}</span>
                    <span>📅 {formatDate(b.showDate)}</span>
                    <span>🕖 {formatTime(b.showTime)}</span>
                    <span>#{b.id} · {formatPrice(b.amount)}</span>
                  </div>
                </div>
                <div className="booking-side">
                  <div>
                    <small>Seat</small>
                    <div className="booking-seat">{b.seatNumber}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Link to={`/booking/${b.id}`} state={{ booking: b }} className="btn btn-ghost btn-sm">View</Link>
                    {!cancelled && (
                      <button className="btn btn-outline btn-sm" onClick={() => setToCancel(b)}>Cancel</button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {toCancel && (
        <ConfirmModal
          title="Cancel this booking?"
          message={`Seat ${toCancel.seatNumber} for ${toCancel.movieTitle} on ${formatDate(toCancel.showDate)} at ${formatTime(toCancel.showTime)} will be released. This cannot be undone.`}
          confirmLabel="Yes, cancel booking"
          loading={cancelling}
          onConfirm={handleCancel}
          onCancel={() => setToCancel(null)}
        />
      )}

      <Toast message={toast.message} type={toast.type} onClose={closeToast} />
    </div>
  );
}
