import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail, showView } from "../mocks/mockData";

/** Backend may send "14:00:00"; the UI works with "14:00". */
const normalize = (show) => ({
  ...show,
  showTime: show.showTime?.slice(0, 5),
  location: show.location ?? show.theatreLocation ?? "",
});

/** GET /shows/movie/{movieId} -> shows with theatre name/city, date and time */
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

/** POST /shows {movieId, theatreId, showDate, showTime} */
export async function createShow(show) {
  if (USE_MOCK) {
    const created = { ...show, id: db.nextIds.show++ };
    db.shows.push(created);
    saveDb();
    return respond(showView(created));
  }
  const { data } = await api.post("/shows", show);
  return data;
}

/** PUT /shows/{id} */
export async function updateShow(id, show) {
  if (USE_MOCK) {
    const index = db.shows.findIndex((s) => s.id === id);
    if (index === -1) return fail(404, "Show not found.");
    db.shows[index] = { ...db.shows[index], ...show, id };
    saveDb();
    return respond(showView(db.shows[index]));
  }
  const { data } = await api.put(`/shows/${id}`, show);
  return data;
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
