import { useEffect, useMemo, useState } from "react";
import MovieCard, { MovieCardSkeleton } from "../components/MovieCard";
import StateMessage from "../components/StateMessage";
import { getMovies } from "../services/movieService";
import { getErrorMessage } from "../services/api";
import "../styles/movies.css";

export default function Movies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("All");

  const fetchMovies = () =>
    getMovies()
      .then(setMovies)
      .catch((err) => setError(getErrorMessage(err, "Could not load movies.")))
      .finally(() => setLoading(false));

  useEffect(() => {
    fetchMovies();
  }, []);

  const retry = () => {
    setLoading(true);
    setError("");
    fetchMovies();
  };

  // Genre chips are built from the data, so new genres show up automatically.
  const genres = useMemo(() => ["All", ...new Set(movies.map((m) => m.genre).filter(Boolean))], [movies]);

  const visible = movies.filter((m) => {
    const matchesTitle = m.title.toLowerCase().includes(search.trim().toLowerCase());
    const matchesGenre = genre === "All" || m.genre === genre;
    return matchesTitle && matchesGenre;
  });

  const clearFilters = () => {
    setSearch("");
    setGenre("All");
  };

  return (
    <div className="container">
      <header className="page-header">
        <span className="eyebrow">Now showing</span>
        <h1 className="page-title">All <span>Movies</span></h1>
        <p className="page-subtitle">Find something to watch tonight.</p>
      </header>

      <div className="filters">
        <div className="search-box">
          <input
            type="search"
            className="input"
            placeholder="Search by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search movies by title"
          />
        </div>
        <div className="chip-row" role="group" aria-label="Filter by genre">
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              className={`filter-chip ${genre === g ? "active" : ""}`}
              onClick={() => setGenre(g)}
              aria-pressed={genre === g}
            >
              {g}
            </button>
          ))}
        </div>
        {!loading && !error && (
          <span className="result-count">{visible.length} of {movies.length} movies</span>
        )}
      </div>

      {error ? (
        <StateMessage
          icon="📡"
          title="Projector trouble"
          text={error}
          action={<button className="btn btn-outline" onClick={retry}>Try again</button>}
        />
      ) : loading ? (
        <div className="movie-grid">
          {Array.from({ length: 8 }, (_, i) => <MovieCardSkeleton key={i} />)}
        </div>
      ) : visible.length === 0 ? (
        <StateMessage
          icon="🔎"
          title="No matches"
          text="No movies match your search. Try another title or genre."
          action={<button className="btn btn-outline" onClick={clearFilters}>Clear filters</button>}
        />
      ) : (
        <div className="movie-grid">
          {visible.map((movie, i) => <MovieCard key={movie.id} movie={movie} index={i} />)}
        </div>
      )}
    </div>
  );
}
