import api, { USE_MOCK } from "./api";
import { db, saveDb, respond, fail } from "../mocks/mockData";

function normalize(theatre) {
  if (theatre.city !== undefined) return theatre;
  const parts = (theatre.location || "").split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { ...theatre, location: parts.slice(0, -1).join(", "), city: parts[parts.length - 1] };
  }
  return { ...theatre, city: theatre.location || "" };
}

function toPayload(theatre) {
  const combined = [theatre.location?.trim(), theatre.city?.trim()].filter(Boolean).join(", ");
  return { ...theatre, location: combined || theatre.location };
}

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
  const { data } = await api.post("/theatres", toPayload(theatre));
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
  const { data } = await api.put(`/theatres/${id}`, toPayload(theatre));
  return normalize(data);
}

/** DELETE /theatres/{id} (mock: also removes its shows) */
export async function deleteTheatre(id) {
  if (USE_MOCK) {
    db.theatres = db.theatres.filter((t) => t.id !== id);
    db.shows = db.shows.filter((s) => s.theatreId !== id);
    saveDb();
    return respond(null);
  }
  await api.delete(`/theatres/${id}`);
}
