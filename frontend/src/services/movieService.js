import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail } from "../mocks/mockData";

/** Fallback poster look for movies coming from a backend without poster fields. */
const DEFAULT_GRADIENT = ["#2b1d0e", "#7a1f2b"];

/** Make sure every movie has the fields the UI expects. */
function normalize(movie) {
  return {
    ...movie,
    durationMinutes: movie.durationMinutes ?? movie.duration,
    rating: movie.rating ?? 8.5,
    posterGradient: movie.posterGradient || DEFAULT_GRADIENT,
    posterEmoji: movie.posterEmoji || "🎬",
  };
}

/** GET /movies */
export async function getMovies() {
  if (USE_MOCK) return respond(db.movies.map(normalize));
  const { data } = await api.get("/movies");
  return data.map(normalize);
}

/** GET /movies/{id} */
export async function getMovieById(id) {
  if (USE_MOCK) {
    const movie = db.movies.find((m) => m.id === Number(id));
    return movie ? respond(normalize(movie)) : fail(404, "Movie not found.");
  }
  const { data } = await api.get(`/movies/${id}`);
  return normalize(data);
}

/* ---------- Admin ---------- */

/** POST /movies */
export async function createMovie(movie) {
  if (USE_MOCK) {
    const created = normalize({ ...movie, id: db.nextIds.movie++ });
    db.movies.push(created);
    saveDb();
    return respond(created);
  }
  const { data } = await api.post("/movies", movie);
  return data;
}

/** PUT /movies/{id} */
export async function updateMovie(id, movie) {
  if (USE_MOCK) {
    const index = db.movies.findIndex((m) => m.id === id);
    if (index === -1) return fail(404, "Movie not found.");
    db.movies[index] = normalize({ ...db.movies[index], ...movie, id });
    saveDb();
    return respond(db.movies[index]);
  }
  const { data } = await api.put(`/movies/${id}`, movie);
  return data;
}

/** DELETE /movies/{id} (mock: also removes its shows, like a cascade) */
export async function deleteMovie(id) {
  if (USE_MOCK) {
    db.movies = db.movies.filter((m) => m.id !== id);
    db.shows = db.shows.filter((s) => s.movieId !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/movies/${id}`);
}
