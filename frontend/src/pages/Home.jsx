import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MovieCard, { MovieCardSkeleton } from "../components/MovieCard";
import StateMessage from "../components/StateMessage";
import { getMovies } from "../services/movieService";
import { getErrorMessage } from "../services/api";
import "../styles/home.css";

const FALLBACK_TITLES = ["Now Showing", "Fresh Popcorn", "Best Seats", "Flat Rs 150"];

export default function Home() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMovies()
      .then(setMovies)
      .catch((err) => setError(getErrorMessage(err, "Could not load movies.")))
      .finally(() => setLoading(false));
  }, []);

  const titles = movies.length ? movies.map((m) => m.title) : FALLBACK_TITLES;
  // Rendered twice so the CSS animation can loop seamlessly.
  const marqueeItems = [...titles, ...titles];

  return (
    <>
      <section className="hero">
        <div className="hero-beam left" aria-hidden="true" />
        <div className="hero-beam right" aria-hidden="true" />
        <div className="hero-glow" aria-hidden="true" />

        <div className="hero-content">
          <span className="eyebrow">🎟️ Tonight in Hyderabad</span>
          <h1>
            Your next movie <span className="gold">awaits</span>
          </h1>
          <p>Pick a film, choose your seat on a live seat map and get your ticket in seconds. Every seat, one flat price.</p>
          <div className="hero-actions">
            <Link to="/movies" className="btn btn-primary btn-lg">Browse movies</Link>
            <a href="#now-showing" className="btn btn-outline btn-lg">Now showing</a>
          </div>
          <div className="hero-stats">
            <div><strong>{movies.length || "8"}+</strong><span>Movies</span></div>
            <div><strong>3</strong><span>Theatres</span></div>
            <div><strong>Rs 150</strong><span>Any seat</span></div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {marqueeItems.map((title, i) => (
            <span className="marquee-item" key={i}>{title}</span>
          ))}
        </div>
      </div>

      <div className="container">
        <section className="section" id="now-showing">
          <div className="section-head">
            <div>
              <span className="eyebrow">In cinemas</span>
              <h2 className="page-title">Now <span>Showing</span></h2>
            </div>
            <Link to="/movies" className="btn btn-ghost">See all →</Link>
          </div>

          {error ? (
            <StateMessage icon="📡" title="Projector trouble" text={error} />
          ) : (
            <div className="movie-grid">
              {loading
                ? Array.from({ length: 8 }, (_, i) => <MovieCardSkeleton key={i} />)
                : movies.slice(0, 8).map((movie, i) => <MovieCard key={movie.id} movie={movie} index={i} />)}
            </div>
          )}
          {!loading && !error && movies.length === 0 && (
            <StateMessage title="No movies yet" text="Check back soon, new releases are on the way." />
          )}
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">How it works</span>
              <h2 className="page-title">Three steps to <span>showtime</span></h2>
            </div>
          </div>
          <div className="steps">
            {[
              ["🎬", "Pick a movie", "Browse what's playing and open any title for details."],
              ["🕖", "Choose a show", "Select a date, a theatre and the time that suits you."],
              ["💺", "Grab your seat", "Tap a free seat, confirm, and your ticket is ready."],
            ].map(([icon, title, text], i) => (
              <div className="card step" key={title}>
                <span className="step-num">0{i + 1}</span>
                <span className="step-icon" aria-hidden="true">{icon}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
