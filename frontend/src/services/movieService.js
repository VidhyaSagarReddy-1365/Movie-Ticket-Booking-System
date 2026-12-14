import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail } from "../mocks/mockData";

/* The backend stores no poster art, so every movie gets a stable gradient + emoji. */
const GRADIENTS = [
  ["#0f2027", "#2c5364"], ["#141e30", "#243b55"], ["#c79a4b", "#5b2c06"], ["#ff0080", "#3a1c71"],
  ["#f12711", "#3a0b05"], ["#232526", "#7f5a83"], ["#00c6ff", "#0047ab"], ["#3d4e3a", "#11160f"],
];
const GENRE_EMOJI = {
  "sci-fi": "🪐", action: "💥", thriller: "🔪", drama: "🎭", comedy: "😂", horror: "👻",
  animation: "✨", adventure: "🧭", romance: "💘", fantasy: "🐉",
};

/**
 * Map a movie from either backend shape to the one the UI uses.
 * Backend: {id,title,genre,language,duration,description,posterUrl}
 * UI:      {..., durationMinutes, rating (may be null), posterGradient, posterEmoji}
 */
function normalize(movie) {
  return {
    ...movie,
    durationMinutes: movie.durationMinutes ?? movie.duration,
    rating: movie.rating ?? null,
    posterGradient: movie.posterGradient || GRADIENTS[(movie.id ?? 0) % GRADIENTS.length],
    // "Action/Sci-Fi" -> look up "action"
    posterEmoji: movie.posterEmoji || GENRE_EMOJI[(movie.genre || "").split("/")[0].trim().toLowerCase()] || "🎬",
  };
}

/** UI form -> backend MovieRequest {title,genre,language,duration,description,posterUrl} */
function toRequest(movie) {
  return {
    title: movie.title,
    genre: movie.genre,
    language: movie.language,
    duration: movie.durationMinutes,
    description: movie.description,
    posterUrl: movie.posterUrl || null,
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
  const { data } = await api.post("/movies", toRequest(movie));
  return normalize(data);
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
  const { data } = await api.put(`/movies/${id}`, toRequest(movie));
  return normalize(data);
}

/** DELETE /movies/{id}: refused (409) while the movie still has shows, in both modes. */
export async function deleteMovie(id) {
  if (USE_MOCK) {
    if (db.shows.some((s) => s.movieId === id)) {
      return fail(409, "Cannot delete a movie that still has shows. Delete its shows first.");
    }
    db.movies = db.movies.filter((m) => m.id !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/movies/${id}`);
}
