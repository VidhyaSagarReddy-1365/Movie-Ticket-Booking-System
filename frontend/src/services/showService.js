import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail, showView } from "../mocks/mockData";
import { splitLocation } from "./theatreService";

/** Every new show gets 30 seats: rows A-C x 10 (the backend creates them). */
const SEAT_LAYOUT = { rows: 3, seatsPerRow: 10 };

/**
 * Backend ShowResponse: {id, movieId, movieTitle, theatreId, theatreName, theatreLocation,
 *                        showDate, showTime "14:00:00", totalSeats, availableSeats}
 * UI also wants: showTime "14:00", location, city.
 */
function normalize(show) {
  const place = show.theatreLocation !== undefined ? splitLocation(show.theatreLocation) : {};
  return { ...show, ...place, showTime: show.showTime?.slice(0, 5) };
}

/** GET /shows/movie/{movieId} -> shows with theatre name/location, date and time */
export async function getShowsByMovie(movieId) {
  if (USE_MOCK) {
    const shows = db.shows.filter((s) => s.movieId === Number(movieId)).map(showView);
    return respond(shows);
  }
  const { data } = await api.get(`/shows/movie/${movieId}`);
  return data.map(normalize);
}

/** GET /shows/{id} (used when the seat page is opened directly) */
export async function getShowById(id) {
  if (USE_MOCK) {
    const show = db.shows.find((s) => s.id === Number(id));
    return show ? respond(showView(show)) : fail(404, "Show not found.");
  }
  const { data } = await api.get(`/shows/${id}`);
  return normalize(data);
}

/* ---------- Admin ---------- */

/** GET /shows */
export async function getAllShows() {
  if (USE_MOCK) return respond(db.shows.map(showView));
  const { data } = await api.get("/shows");
  return data.map(normalize);
}

/** POST /shows {movieId, theatreId, showDate, showTime, rows, seatsPerRow} */
export async function createShow(show) {
  if (USE_MOCK) {
    const created = { ...show, id: db.nextIds.show++ };
    db.shows.push(created);
    saveDb();
    return respond(showView(created));
  }
  const { data } = await api.post("/shows", { ...show, ...SEAT_LAYOUT });
  return normalize(data);
}

/**
 * Update a show.
 * The backend has no PUT /shows/{id}, so in real mode we delete the show and create it
 * again (it gets a new id). The backend refuses to delete a show that has bookings,
 * which also protects booked shows here.
 */
export async function updateShow(id, show) {
  if (USE_MOCK) {
    const index = db.shows.findIndex((s) => s.id === id);
    if (index === -1) return fail(404, "Show not found.");
    db.shows[index] = { ...db.shows[index], ...show, id };
    saveDb();
    return respond(showView(db.shows[index]));
  }
  await api.delete(`/shows/${id}`);
  const { data } = await api.post("/shows", { ...show, ...SEAT_LAYOUT });
  return normalize(data);
}

/** DELETE /shows/{id} */
export async function deleteShow(id) {
  if (USE_MOCK) {
    db.shows = db.shows.filter((s) => s.id !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/shows/${id}`);
}
