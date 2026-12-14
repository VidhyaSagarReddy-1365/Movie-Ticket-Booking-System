import { Link } from "react-router-dom";
import "../styles/movies.css";

/** Builds the CSS background for a movie's poster from its two gradient colours. */
export function posterStyle(movie) {
  const [from, to] = movie.posterGradient;
  return { background: `linear-gradient(160deg, ${from} 0%, ${to} 100%)` };
}

export function formatDuration(minutes) {
  if (!minutes) return "";
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** Tall 2:3 poster card. Hover lifts it and reveals "Book Now". */
export default function MovieCard({ movie, index = 0 }) {
  return (
    <Link
      to={`/movies/${movie.id}`}
      className="movie-card fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 0.05}s` }}
      aria-label={`${movie.title}, ${movie.genre}, rated ${movie.rating}`}
    >
      <div className="poster" style={posterStyle(movie)}>
        <span className="poster-rating">★ {movie.rating}</span>
        <span className="poster-emoji" aria-hidden="true">{movie.posterEmoji}</span>
        <span className="poster-title">{movie.title}</span>
        <div className="poster-overlay">
          <span className="btn btn-primary btn-sm">Book Now</span>
        </div>
      </div>
      <div className="movie-card-info">
        <h3>{movie.title}</h3>
        <div className="movie-card-meta">
          <span className="chip">{movie.genre}</span>
          <span className="muted">{movie.language} · {formatDuration(movie.durationMinutes)}</span>
        </div>
      </div>
    </Link>
  );
}

/** Placeholder card shown while movies are loading. */
export function MovieCardSkeleton() {
  return (
    <div className="movie-card-skeleton" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: "2 / 3" }} />
      <div className="skeleton" style={{ height: 16, width: "70%", marginTop: 12 }} />
      <div className="skeleton" style={{ height: 12, width: "45%", marginTop: 8 }} />
    </div>
  );
}
