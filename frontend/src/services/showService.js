import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail, showView } from "../mocks/mockData";
import { splitLocation } from "./theatreService";

/**
 * Backend ShowResponse: {id, movieId, movieTitle, theatreId, theatreName, theatreLocation,
 *                        showDate, showTime "14:00:00", totalSeats, availableSeats}
 * UI also wants: showTime "14:00", location, city.
 */
function normalize(show) {
  const place = show.theatreLocation !== undefined ? splitLocation(show.theatreLocation) : {};
  return { ...show, ...place, showTime: show.showTime?.slice(0, 5) };
}

/* ---------- Mock versions of the backend's show rules ---------- */

function mockRuleError(show, ignoreId) {
  const start = new Date(`${show.showDate}T${show.showTime}`);
  if (start < new Date()) return fail(400, "Show date and time cannot be in the past");
  const clash = db.shows.some(
    (s) => s.id !== ignoreId && s.theatreId === show.theatreId && s.showDate === show.showDate && s.showTime === show.showTime
  );
  if (clash) return fail(409, "A show is already scheduled at this theatre, date, and time");
  return null;
}

const mockHasBookings = (showId, onlyConfirmed) =>
  db.bookings.some((b) => b.showId === showId && (!onlyConfirmed || b.status === "CONFIRMED"));

/* ---------- Customer ---------- */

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

/**
 * POST /shows {movieId, theatreId, showDate, showTime}
 * The backend creates the 30 seats (A1-C10) itself, rejects past times (400)
 * and a second show in the same theatre slot (409).
 */
export async function createShow(show) {
  if (USE_MOCK) {
    const error = mockRuleError(show);
    if (error) return error;
    const created = { ...show, id: db.nextIds.show++ };
    db.shows.push(created);
    saveDb();
    return respond(showView(created));
  }
  const { data } = await api.post("/shows", show);
  return normalize(data);
}

/** PUT /shows/{id}: keeps the seats; refused (409) while the show has confirmed bookings. */
export async function updateShow(id, show) {
  if (USE_MOCK) {
    const index = db.shows.findIndex((s) => s.id === id);
    if (index === -1) return fail(404, "Show not found.");
    if (mockHasBookings(id, true)) return fail(409, "Cannot edit a show with active bookings. Cancel its bookings first.");
    const error = mockRuleError(show, id);
    if (error) return error;
    db.shows[index] = { ...db.shows[index], ...show, id };
    saveDb();
    return respond(showView(db.shows[index]));
  }
  const { data } = await api.put(`/shows/${id}`, show);
  return normalize(data);
}

/** DELETE /shows/{id}: refused (409) if the show has any bookings. */
export async function deleteShow(id) {
  if (USE_MOCK) {
    if (mockHasBookings(id, false)) return fail(409, "Cannot delete a show that has bookings (including cancelled ones).");
    db.shows = db.shows.filter((s) => s.id !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/shows/${id}`);
}
