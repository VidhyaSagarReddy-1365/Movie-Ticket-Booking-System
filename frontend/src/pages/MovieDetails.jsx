import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { posterStyle, formatDuration, hasPosterImage } from "../utils/format";
import StateMessage from "../components/StateMessage";
import { getMovieById } from "../services/movieService";
import { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "../styles/movies.css";

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn, isAdmin } = useAuth();

  // result remembers which id it belongs to, so a new id shows the loader again
  const [result, setResult] = useState({ id: null, movie: null, error: "" });
  const loading = result.id !== id;
  const { movie, error } = result;

  useEffect(() => {
    getMovieById(id)
      .then((data) => setResult({ id, movie: data, error: "" }))
      .catch((err) => setResult({ id, movie: null, error: getErrorMessage(err, "Could not load this movie.") }));
  }, [id]);

  const handleBook = () => {
    const target = `/shows/${movie.id}`;
    if (isLoggedIn) {
      navigate(target);
    } else {
      // Guests log in first; Login sends them back to the show selection page.
      navigate("/login", { state: { from: { pathname: target } } });
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="details-inner" style={{ padding: 0 }} aria-busy="true">
          <div className="skeleton" style={{ aspectRatio: "2 / 3" }} />
          <div>
            <div className="skeleton" style={{ height: 60, width: "70%" }} />
            <div className="skeleton" style={{ height: 18, width: "40%", marginTop: 18 }} />
            <div className="skeleton" style={{ height: 80, marginTop: 18 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="container">
        <StateMessage
          icon="🎞️"
          title="Movie not found"
          text={error || "This movie may have been removed."}
          action={<Link to="/movies" className="btn btn-outline">Back to movies</Link>}
        />
      </div>
    );
  }

  return (
    <section className="details-hero">
      <div className="details-backdrop" style={posterStyle(movie)} aria-hidden="true" />
      <div className="container details-inner">
        <div className="poster" style={posterStyle(movie)}>
          {movie.rating != null && <span className="poster-rating">★ {movie.rating}</span>}
          {!hasPosterImage(movie) && <span className="poster-emoji" aria-hidden="true">{movie.posterEmoji}</span>}
          <span className="poster-title">{movie.title}</span>
        </div>

        <div className="fade-up">
          <Link to="/movies" className="back-link">← All movies</Link>
          <h1 className="details-title">{movie.title}</h1>
          <div className="details-meta">
            {movie.rating != null && (
              <span className="rating" aria-label={`Rating ${movie.rating} out of 10`}>★ {movie.rating}/10</span>
            )}
            <span className="chip">{movie.genre}</span>
            <span className="chip">{movie.language}</span>
          </div>
          <p className="details-desc">{movie.description}</p>

          <div className="details-facts">
            <div><small>Duration</small><strong>{formatDuration(movie.durationMinutes)}</strong></div>
            <div><small>Language</small><strong>{movie.language}</strong></div>
            <div><small>Ticket</small><strong>Rs 150</strong></div>
          </div>

          <div className="details-actions">
            {isAdmin ? (
              <Link to="/admin/movies" className="btn btn-outline btn-lg">Manage in admin</Link>
            ) : (
              <button className="btn btn-primary btn-lg" onClick={handleBook}>
                🎟️ Book Ticket
              </button>
            )}
            {!isLoggedIn && <span className="muted">You'll be asked to log in first.</span>}
          </div>
        </div>
      </div>
    </section>
  );
}
