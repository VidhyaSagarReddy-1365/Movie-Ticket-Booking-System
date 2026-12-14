import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { posterStyle } from "../components/MovieCard";
import StateMessage from "../components/StateMessage";
import { getMovieById } from "../services/movieService";
import { getShowsByMovie } from "../services/showService";
import { getErrorMessage } from "../services/api";
import { datePillParts, formatTime, isPastShow, todayISO } from "../utils/format";
import "../styles/shows.css";

/** Group a flat list of shows into [{ theatreId, theatreName, location, shows: [...] }]. */
function groupByTheatre(shows) {
  const groups = {};
  for (const show of shows) {
    if (!groups[show.theatreId]) {
      groups[show.theatreId] = {
        theatreId: show.theatreId,
        theatreName: show.theatreName,
        location: [show.location, show.city].filter(Boolean).join(", "),
        shows: [],
      };
    }
    groups[show.theatreId].shows.push(show);
  }
  return Object.values(groups).map((g) => ({
    ...g,
    shows: g.shows.sort((a, b) => a.showTime.localeCompare(b.showTime)),
  }));
}

export default function ShowSelection() {
  const { movieId } = useParams();
  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMovieById(movieId), getShowsByMovie(movieId)])
      .then(([movieData, showData]) => {
        setMovie(movieData);
        setShows(showData);
      })
      .catch((err) => setError(getErrorMessage(err, "Could not load shows.")))
      .finally(() => setLoading(false));
  }, [movieId]);

  // Unique, sorted dates that have at least one show (past dates hidden).
  const dates = useMemo(() => {
    const today = todayISO();
    return [...new Set(shows.map((s) => s.showDate))].filter((d) => d >= today).sort();
  }, [shows]);

  const activeDate = selectedDate || dates[0];
  const theatres = groupByTheatre(shows.filter((s) => s.showDate === activeDate));

  if (loading) {
    return (
      <div className="container" aria-busy="true">
        <div className="skeleton" style={{ height: 70, width: 320, marginBottom: 28 }} />
        <div className="skeleton" style={{ height: 80, marginBottom: 20 }} />
        {[1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 100, marginBottom: 16 }} />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <StateMessage icon="📡" title="Couldn't load shows" text={error}
          action={<Link to="/movies" className="btn btn-outline">Back to movies</Link>} />
      </div>
    );
  }

  return (
    <div className="container">
      <Link to={`/movies/${movieId}`} className="back-link">← Movie details</Link>
      <header className="show-header">
        {movie && (
          <div className="show-thumb" style={posterStyle(movie)} aria-hidden="true">{movie.posterEmoji}</div>
        )}
        <div>
          <span className="eyebrow">Select a show</span>
          <h1 className="page-title">{movie?.title}</h1>
          <p className="page-subtitle">{movie?.genre} · {movie?.language}</p>
        </div>
      </header>

      {dates.length === 0 ? (
        <StateMessage icon="🗓️" title="No shows scheduled" text="There are no upcoming shows for this movie yet. Please check back later."
          action={<Link to="/movies" className="btn btn-outline">Browse other movies</Link>} />
      ) : (
        <>
          <div className="date-strip" role="tablist" aria-label="Show dates">
            {dates.map((date) => {
              const p = datePillParts(date);
              return (
                <button
                  key={date}
                  role="tab"
                  aria-selected={date === activeDate}
                  className={`date-pill ${date === activeDate ? "active" : ""}`}
                  onClick={() => setSelectedDate(date)}
                >
                  <small>{p.day}</small>
                  <strong>{p.date}</strong>
                  <small>{p.month}</small>
                  <em>{p.label}</em>
                </button>
              );
            })}
          </div>

          <div className="show-legend">
            <span>🟢 Available</span>
            <span>Flat Rs 150 per seat</span>
          </div>

          <div className="theatre-list">
            {theatres.map((theatre, i) => (
              <div className="card theatre-card" key={theatre.theatreId} style={{ animationDelay: `${i * 0.06}s` }}>
                <div>
                  <div className="theatre-name"><span aria-hidden="true">🏛️</span> {theatre.theatreName}</div>
                  <div className="theatre-loc">{theatre.location}</div>
                </div>
                <div className="time-chips">
                  {theatre.shows.map((show) => {
                    const past = isPastShow(show.showDate, show.showTime);
                    return (
                      <Link
                        key={show.id}
                        to={`/seats/${show.id}`}
                        state={{ show, movie }}
                        className={`time-chip ${past ? "disabled" : ""}`}
                        aria-disabled={past}
                        tabIndex={past ? -1 : undefined}
                        aria-label={`${formatTime(show.showTime)} at ${theatre.theatreName}${past ? " (started)" : ""}`}
                      >
                        {formatTime(show.showTime)}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
