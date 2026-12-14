import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail } from "../mocks/mockData";

/**
 * The backend has a single `location` string ("Kukatpally, Hyderabad").
 * The UI shows area and city separately, so split on the last comma.
 */
export function splitLocation(fullLocation = "") {
  const i = fullLocation.lastIndexOf(",");
  if (i === -1) return { location: fullLocation.trim(), city: "" };
  return { location: fullLocation.slice(0, i).trim(), city: fullLocation.slice(i + 1).trim() };
}

function normalize(theatre) {
  if (theatre.city !== undefined) return theatre; // mock shape already has city
  return { ...theatre, ...splitLocation(theatre.location) };
}

/** UI form -> backend TheatreRequest {name, location} */
const toRequest = (t) => ({ name: t.name, location: [t.location, t.city].filter(Boolean).join(", ") });

/** GET /theatres */
export async function getTheatres() {
  if (USE_MOCK) return respond(db.theatres);
  const { data } = await api.get("/theatres");
  return data.map(normalize);
}

/** POST /theatres */
export async function createTheatre(theatre) {
  if (USE_MOCK) {
    const created = { ...theatre, id: db.nextIds.theatre++ };
    db.theatres.push(created);
    saveDb();
    return respond(created);
  }
  const { data } = await api.post("/theatres", toRequest(theatre));
  return normalize(data);
}

/** PUT /theatres/{id} */
export async function updateTheatre(id, theatre) {
  if (USE_MOCK) {
    const index = db.theatres.findIndex((t) => t.id === id);
    if (index === -1) return fail(404, "Theatre not found.");
    db.theatres[index] = { ...db.theatres[index], ...theatre, id };
    saveDb();
    return respond(db.theatres[index]);
  }
  const { data } = await api.put(`/theatres/${id}`, toRequest(theatre));
  return normalize(data);
}

/** DELETE /theatres/{id}: refused (409) while the theatre still has shows, in both modes. */
export async function deleteTheatre(id) {
  if (USE_MOCK) {
    if (db.shows.some((s) => s.theatreId === id)) {
      return fail(409, "Cannot delete a theatre that still has shows. Delete its shows first.");
    }
    db.theatres = db.theatres.filter((t) => t.id !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/theatres/${id}`);
}
