import { formatDate, formatTime, formatPrice } from "../utils/format";

/** Admin table of bookings, used on the dashboard and the bookings page. */
export default function BookingsTable({ bookings, emptyText = "No bookings found." }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Customer</th>
            <th>Movie</th>
            <th>Theatre</th>
            <th>Show</th>
            <th>Seat</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {bookings.length === 0 ? (
            <tr><td colSpan={8} className="table-empty">{emptyText}</td></tr>
          ) : (
            bookings.map((b) => (
              <tr key={b.id}>
                <td>#{b.id}</td>
                <td>
                  <div>{b.userName}</div>
                  <div className="cell-muted">{b.userEmail}</div>
                </td>
                <td style={{ fontWeight: 600 }}>{b.movieTitle}</td>
                <td>{b.theatreName}</td>
                <td>
                  <div>{formatDate(b.showDate)}</div>
                  <div className="cell-muted">{formatTime(b.showTime)}</div>
                </td>
                <td><strong style={{ color: "var(--gold)" }}>{b.seatNumber}</strong></td>
                <td>{formatPrice(b.amount)}</td>
                <td>
                  <span className={`badge ${b.status === "CANCELLED" ? "badge-danger" : "badge-success"}`}>{b.status}</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
