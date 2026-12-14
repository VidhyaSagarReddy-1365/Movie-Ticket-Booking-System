import { useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import BookingsTable from "../../components/BookingsTable";
import StateMessage from "../../components/StateMessage";
import { getAllBookings } from "../../services/bookingService";
import { getErrorMessage } from "../../services/api";

export default function ViewBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");

  useEffect(() => {
    getAllBookings()
      .then(setBookings)
      .catch((err) => setError(getErrorMessage(err, "Could not load bookings.")))
      .finally(() => setLoading(false));
  }, []);

  const term = search.trim().toLowerCase();
  const visible = bookings.filter((b) => {
    const matchesStatus = status === "ALL" || b.status === status;
    const matchesSearch =
      !term ||
      [b.userName, b.userEmail, b.movieTitle, b.theatreName, b.seatNumber, String(b.id)]
        .some((v) => (v || "").toLowerCase().includes(term));
    return matchesStatus && matchesSearch;
  });

  return (
    <AdminLayout title={<>All <span>Bookings</span></>} subtitle="Every booking made by every customer.">
      {error ? (
        <StateMessage icon="📡" title="Couldn't load bookings" text={error} />
      ) : (
        <div className="panel">
          <div className="panel-head">
            <h2>{loading ? "Loading..." : `${visible.length} booking${visible.length === 1 ? "" : "s"}`}</h2>
            <div className="toolbar">
              <input
                type="search"
                className="input"
                placeholder="Search customer, movie, seat..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search bookings"
              />
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
                <option value="ALL">All statuses</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div style={{ padding: 20 }}><div className="skeleton" style={{ height: 220 }} /></div>
          ) : (
            <BookingsTable bookings={visible} emptyText={bookings.length ? "No bookings match your filters." : "No bookings yet."} />
          )}
        </div>
      )}
    </AdminLayout>
  );
}
