import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import BookingsTable from "../../components/BookingsTable";
import StateMessage from "../../components/StateMessage";
import { getMovies } from "../../services/movieService";
import { getTheatres } from "../../services/theatreService";
import { getAllShows } from "../../services/showService";
import { getAllBookings } from "../../services/bookingService";
import { getErrorMessage } from "../../services/api";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // The dashboard has no dedicated API: counts are derived from the list endpoints.
    Promise.all([getMovies(), getTheatres(), getAllShows(), getAllBookings()])
      .then(([movies, theatres, shows, bookings]) => setData({ movies, theatres, shows, bookings }))
      .catch((err) => setError(getErrorMessage(err, "Could not load dashboard data.")));
  }, []);

  if (error) {
    return (
      <AdminLayout title="Dashboard">
        <StateMessage icon="📡" title="Couldn't load stats" text={error} />
      </AdminLayout>
    );
  }

  const confirmed = data ? data.bookings.filter((b) => b.status === "CONFIRMED") : [];
  const stats = data
    ? [
        { label: "Movies", value: data.movies.length, icon: "🎬", to: "/admin/movies" },
        { label: "Theatres", value: data.theatres.length, icon: "🏛️", to: "/admin/theatres" },
        // Each count is the length of the same list its page shows, so the numbers always match.
        { label: "Shows", value: data.shows.length, icon: "🕖", to: "/admin/shows" },
        { label: "Bookings", value: data.bookings.length, icon: "🎟️", to: "/admin/bookings" },
        { label: "Confirmed", value: confirmed.length, icon: "✅", to: "/admin/bookings" },
        { label: "Cancelled", value: data.bookings.length - confirmed.length, icon: "✖️", to: "/admin/bookings", danger: true },
        { label: "Revenue (Rs)", value: confirmed.reduce((sum, b) => sum + (b.amount || 150), 0), icon: "💰", to: "/admin/bookings" },
      ]
    : [];

  return (
    <AdminLayout title={<>Admin <span>Dashboard</span></>} subtitle="A quick look at what's happening at MovieBook.">
      <div className="stat-grid">
        {data
          ? stats.map((s, i) => (
              <Link
                key={s.label}
                to={s.to}
                className="stat-card"
                style={{ animationDelay: `${i * 0.05}s`, ...(s.danger ? { "--accent-glow": "var(--crimson-glow)" } : {}) }}
              >
                <span className="stat-icon" aria-hidden="true">{s.icon}</span>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </Link>
            ))
          : Array.from({ length: 7 }, (_, i) => <div key={i} className="skeleton" style={{ height: 130 }} />)}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent bookings</h2>
          <Link to="/admin/bookings" className="btn btn-ghost btn-sm">View all →</Link>
        </div>
        {data ? (
          <BookingsTable bookings={data.bookings.slice(0, 5)} emptyText="No bookings yet." />
        ) : (
          <div style={{ padding: 20 }}><div className="skeleton" style={{ height: 160 }} /></div>
        )}
      </div>
    </AdminLayout>
  );
}
