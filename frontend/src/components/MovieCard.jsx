import { Link } from "react-router-dom";
import { posterStyle, formatDuration, hasPosterImage } from "../utils/format";
import "../styles/movies.css";

/** Tall 2:3 poster card. Hover lifts it and reveals "Book Now". */
export default function MovieCard({ movie, index = 0 }) {
  return (
    <Link
      to={`/movies/${movie.id}`}
      className="movie-card fade-up"
      style={{ animationDelay: `${Math.min(index, 8) * 0.05}s` }}
      aria-label={`${movie.title}, ${movie.genre}${movie.rating != null ? `, rated ${movie.rating}` : ""}`}
    >
      <div className="poster" style={posterStyle(movie)}>
        {movie.rating != null && <span className="poster-rating">★ {movie.rating}</span>}
        {!hasPosterImage(movie) && <span className="poster-emoji" aria-hidden="true">{movie.posterEmoji}</span>}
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
