import { Fragment, useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Seat from "../components/Seat";
import Toast from "../components/Toast";
import StateMessage from "../components/StateMessage";
import { getShowById } from "../services/showService";
import { getSeatsByShow, createBooking, isSeatTakenError, SEAT_TAKEN_MESSAGE } from "../services/bookingService";
import { getErrorMessage } from "../services/api";
import { formatDate, formatTime, formatPrice } from "../utils/format";
import "../styles/booking.css";

const TICKET_PRICE = 150;

/** Group seats into rows by their letter: { A: [...], B: [...] }, sorted by number. */
function groupRows(seats) {
  const rows = {};
  for (const seat of seats) {
    const row = seat.seatNumber.charAt(0);
    (rows[row] ||= []).push(seat);
  }
  for (const row of Object.values(rows)) {
    row.sort((a, b) => Number(a.seatNumber.slice(1)) - Number(b.seatNumber.slice(1)));
  }
  return rows;
}

export default function SeatSelection() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // ShowSelection passes the show in router state; fetch it if the page was opened directly.
  const [show, setShow] = useState(location.state?.show || null);
  const [seats, setSeats] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "error" });

  const loadSeats = useCallback(() => getSeatsByShow(showId).then(setSeats), [showId]);

  useEffect(() => {
    const showRequest = location.state?.show ? Promise.resolve(location.state.show) : getShowById(showId);
    Promise.all([showRequest, loadSeats()])
      .then(([showData]) => setShow(showData))
      .catch((err) => setError(getErrorMessage(err, "Could not load the seat map.")))
      .finally(() => setLoading(false));
  }, [showId, loadSeats, location.state]);

  const handleSelect = (seat) => {
    if (seat.booked) return;
    // One seat per booking: clicking another seat replaces the choice, clicking it again clears it.
    setSelected((current) => (current?.id === seat.id ? null : seat));
  };

  const handleConfirm = async () => {
    if (!selected || submitting) return; // guard against double clicks
    setSubmitting(true);
    try {
      const booking = await createBooking({ showId: Number(showId), seatId: selected.id });
      navigate(`/booking/${booking.id}`, { state: { booking, justBooked: true } });
    } catch (err) {
      if (isSeatTakenError(err)) {
        setToast({ message: SEAT_TAKEN_MESSAGE, type: "error" });
        setSelected(null);
        await loadSeats().catch(() => {}); // refresh the map so the taken seat shows as booked
      } else {
        setToast({ message: getErrorMessage(err, "Booking failed. Please try again."), type: "error" });
      }
      setSubmitting(false);
    }
  };

  const closeToast = useCallback(() => setToast((t) => ({ ...t, message: "" })), []);

  if (loading) {
    return (
      <div className="container seat-layout" aria-busy="true">
        <div className="skeleton" style={{ height: 360 }} />
        <div className="skeleton" style={{ height: 360 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <StateMessage icon="💺" title="Seat map unavailable" text={error}
          action={<Link to="/movies" className="btn btn-outline">Back to movies</Link>} />
      </div>
    );
  }

  const rows = groupRows(seats);
  const available = seats.filter((s) => !s.booked).length;

  return (
    <div className="container">
      <Link to={show?.movieId ? `/shows/${show.movieId}` : "/movies"} className="back-link">← Change show</Link>
      <header className="page-header">
        <span className="eyebrow">Choose your seat</span>
        <h1 className="page-title">{show?.movieTitle}</h1>
        <p className="page-subtitle">
          {show?.theatreName} · {formatDate(show?.showDate)} · {formatTime(show?.showTime)} · {available} seats left
        </p>
      </header>

      <div className="seat-layout">
        <section className="card seat-stage" aria-label="Seat map">
          <div className="screen" aria-hidden="true"><span>SCREEN</span></div>

          {available === 0 && (
            <div className="alert alert-error" role="status">This show is sold out. Please pick another show.</div>
          )}

          <div className="seat-rows">
            {Object.entries(rows).map(([row, rowSeats]) => {
              const middle = Math.ceil(rowSeats.length / 2);
              return (
                <div className="seat-row" key={row}>
                  <span className="row-label">{row}</span>
                  {rowSeats.map((seat, i) => (
                    <Fragment key={seat.id}>
                      {i === middle && <span className="aisle" aria-hidden="true" />}
                      <Seat
                        seat={seat}
                        status={seat.booked ? "booked" : selected?.id === seat.id ? "selected" : "available"}
                        onSelect={handleSelect}
                        disabled={submitting}
                      />
                    </Fragment>
                  ))}
                  <span className="row-label">{row}</span>
                </div>
              );
            })}
          </div>

          <div className="seat-legend">
            <span><i className="legend-available" /> Available</span>
            <span><i className="legend-selected" /> Selected</span>
            <span><i className="legend-booked" /> Booked</span>
          </div>
        </section>

        <aside className="card summary" aria-live="polite">
          <h2>Booking summary</h2>
          <div className="summary-row"><span>Movie</span><strong>{show?.movieTitle}</strong></div>
          <div className="summary-row"><span>Theatre</span><strong>{show?.theatreName}</strong></div>
          <div className="summary-row"><span>Date</span><strong>{formatDate(show?.showDate)}</strong></div>
          <div className="summary-row"><span>Time</span><strong>{formatTime(show?.showTime)}</strong></div>
          <div className="summary-row">
            <span>Seat</span>
            {selected ? <strong className="summary-seat">{selected.seatNumber}</strong> : <strong className="muted">Not selected</strong>}
          </div>
          <div className="summary-total">
            <span className="muted">Total</span>
            <strong>{formatPrice(TICKET_PRICE)}</strong>
          </div>
          <button className="btn btn-primary btn-block btn-lg" onClick={handleConfirm} disabled={!selected || submitting}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? "Confirming..." : selected ? `Confirm seat ${selected.seatNumber}` : "Select a seat"}
          </button>
          <p className="summary-note">One seat per booking · Pay at the counter</p>
        </aside>
      </div>

      <Toast message={toast.message} type={toast.type} onClose={closeToast} />
    </div>
  );
}
