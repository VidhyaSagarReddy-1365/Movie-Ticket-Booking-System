import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import StateMessage from "../components/StateMessage";
import { getMyBookingById } from "../services/bookingService";
import { getErrorMessage } from "../services/api";
import { formatDate, formatTime, formatPrice } from "../utils/format";
import "../styles/booking.css";

export default function BookingConfirmation() {
  const { id } = useParams();
  const location = useLocation();

  // Right after booking we already have the data; after a refresh we fetch it.
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.state?.booking) return;
    getMyBookingById(id)
      .then(setBooking)
      .catch((err) => setError(getErrorMessage(err, "Could not load this booking.")))
      .finally(() => setLoading(false));
  }, [id, location.state]);

  if (loading) {
    return (
      <div className="container confirm-page" aria-busy="true">
        <div className="skeleton" style={{ height: 280 }} />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container">
        <StateMessage icon="🎫" title="Ticket not found" text={error}
          action={<Link to="/my-bookings" className="btn btn-outline">My bookings</Link>} />
      </div>
    );
  }

  const cancelled = booking.status === "CANCELLED";
  const code = `MB-${String(booking.id).padStart(6, "0")}`;

  return (
    <div className="container confirm-page">
      <header className="confirm-heading">
        <div className={`confirm-check ${cancelled ? "cancelled" : ""}`} aria-hidden="true">{cancelled ? "✕" : "✓"}</div>
        <span className="eyebrow">{cancelled ? "Booking cancelled" : "You're all set"}</span>
        <h1 className="page-title">{cancelled ? <>Ticket <span>cancelled</span></> : <>Enjoy the <span>show!</span></>}</h1>
        <p className="page-subtitle">
          {cancelled ? "This seat has been released." : "Show this ticket at the counter. Payment is collected at the theatre."}
        </p>
      </header>

      <article className={`ticket ${cancelled ? "cancelled" : ""}`} aria-label="Movie ticket">
        <div className="ticket-main">
          <div className="ticket-brand">
            <span className="logo">MOVIE<span>BOOK</span></span>
            <span className={`badge ${cancelled ? "badge-danger" : "badge-success"}`}>{booking.status}</span>
          </div>
          <h2 className="ticket-title">{booking.movieTitle}</h2>
          <div className="ticket-grid">
            <div><small>Theatre</small><strong>{booking.theatreName}</strong></div>
            <div><small>Date</small><strong>{formatDate(booking.showDate)}</strong></div>
            <div><small>Time</small><strong>{formatTime(booking.showTime)}</strong></div>
          </div>
          <hr className="ticket-divider" />
          <div className="ticket-grid">
            <div><small>Booking ID</small><strong>#{booking.id}</strong></div>
            <div><small>Seats</small><strong>1</strong></div>
            <div><small>Amount</small><strong>{formatPrice(booking.amount)}</strong></div>
          </div>
        </div>

        <div className="ticket-stub">
          <div>
            <small>Seat</small>
            <div className="stub-seat">{booking.seatNumber}</div>
          </div>
          <div style={{ width: "100%" }}>
            <div className="barcode" aria-hidden="true" />
            <div className="ticket-code">{code}</div>
          </div>
        </div>
      </article>

      <div className="confirm-actions">
        <Link to="/my-bookings" className="btn btn-primary">View my bookings</Link>
        <Link to="/movies" className="btn btn-outline">Book another movie</Link>
      </div>
    </div>
  );
}
