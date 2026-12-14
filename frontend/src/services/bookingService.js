import api, { USE_MOCK, getAuthToken, getCurrentUserId } from "./api";
import { db, saveDb, respond, fail, seatsForShow, bookingView, TICKET_PRICE } from "../mocks/mockData";

export const SEAT_TAKEN_MESSAGE = "This seat was just booked by someone else. Please pick another seat.";

/**
 * Accept both a flat booking DTO and a nested one (booking.show.movie.title ...)
 * so a backend response-shape change only needs a fix here.
 */
function normalize(b) {
  const show = b.show || {};
  return {
    ...b,
    showId: b.showId ?? show.id,
    seatId: b.seatId ?? b.seat?.id,
    seatNumber: b.seatNumber ?? b.seat?.seatNumber,
    movieTitle: b.movieTitle ?? show.movie?.title ?? show.movieTitle,
    theatreName: b.theatreName ?? show.theatre?.name ?? show.theatreName,
    city: b.city ?? show.theatre?.city ?? show.city ?? b.theatreLocation ?? "",
    showDate: b.showDate ?? show.showDate,
    showTime: (b.showTime ?? show.showTime ?? "").slice(0, 5),
    amount: b.amount ?? b.price ?? TICKET_PRICE,
    status: b.status ?? "CONFIRMED",
    userName: b.userName ?? b.user?.name,
    userEmail: b.userEmail ?? b.user?.email,
  };
}

/** Mock only: the logged-in user's id is encoded in the fake token. */
function mockCurrentUserId() {
  const token = getAuthToken() || "";
  return Number(token.replace("mock-token-", "")) || null;
}

/** true when the API says the seat is already taken. */
export function isSeatTakenError(err) {
  const msg = (err?.response?.data?.message || "").toLowerCase();
  return err?.response?.status === 409 || msg.includes("already booked");
}

/** Real backend needs the logged-in user's id in paths and bodies. */
function requireUserId() {
  const userId = getCurrentUserId();
  if (!userId) throw { response: { status: 401, data: { message: "Please log in again." } } };
  return userId;
}

/**
 * GET /shows/{showId}/seats -> [{id, showId, seatNumber, available}]
 * The UI uses `booked`, so it is derived from `available`.
 */
export async function getSeatsByShow(showId) {
  if (USE_MOCK) return respond(seatsForShow(Number(showId)));
  const { data } = await api.get(`/shows/${showId}/seats`);
  return data.map((s) => ({ ...s, booked: s.booked ?? !s.available }));
}

/** POST /bookings {showId, seatId} — one seat per booking */
export async function createBooking({ showId, seatId }) {
  if (USE_MOCK) {
    const userId = mockCurrentUserId();
    if (!userId) return fail(401, "Please log in again.");
    const seat = seatsForShow(Number(showId)).find((s) => s.id === seatId);
    if (!seat) return fail(404, "Seat not found.");
    if (seat.booked) return fail(409, SEAT_TAKEN_MESSAGE);

    const booking = {
      id: db.nextIds.booking++,
      userId,
      showId: Number(showId),
      seatId,
      seatNumber: seat.seatNumber,
      amount: TICKET_PRICE,
      status: "CONFIRMED",
      bookedAt: new Date().toISOString(),
    };
    db.bookings.push(booking);
    saveDb();
    return respond(bookingView(booking), 600);
  }
  // Backend BookingRequest is {userId, seatId}; the seat already belongs to one show.
  const { data } = await api.post("/bookings", { userId: requireUserId(), seatId });
  return normalize(data);
}

/** GET /bookings/my */
export async function getMyBookings() {
  if (USE_MOCK) {
    const userId = mockCurrentUserId();
    const mine = db.bookings.filter((b) => b.userId === userId).map(bookingView);
    return respond(mine.sort((a, b) => b.id - a.id));
  }
  const { data } = await api.get(`/bookings/user/${requireUserId()}`);
  return data.map(normalize).sort((a, b) => b.id - a.id);
}

/** Find one of my bookings (used when the confirmation page is refreshed). */
export async function getMyBookingById(id) {
  const mine = await getMyBookings();
  const booking = mine.find((b) => b.id === Number(id));
  if (!booking) throw { response: { status: 404, data: { message: "Booking not found." } } };
  return booking;
}

/** PUT /bookings/{id}/cancel — frees the seat */
export async function cancelBooking(id) {
  if (USE_MOCK) {
    const booking = db.bookings.find((b) => b.id === id && b.userId === mockCurrentUserId());
    if (!booking) return fail(404, "Booking not found.");
    if (booking.status === "CANCELLED") return fail(400, "This booking is already cancelled.");
    booking.status = "CANCELLED";
    saveDb();
    return respond(bookingView(booking));
  }
  const { data } = await api.patch(`/bookings/${id}/cancel`);
  return normalize(data);
}

/** GET /bookings (admin: every booking) */
export async function getAllBookings() {
  if (USE_MOCK) return respond(db.bookings.map(bookingView).sort((a, b) => b.id - a.id));
  // There is no GET /bookings endpoint, so collect each user's bookings.
  const { data: users } = await api.get("/users");
  const perUser = await Promise.all(
    users.map((u) =>
      api.get(`/bookings/user/${u.id}`).then(({ data }) => data.map((b) => normalize({ ...b, userEmail: u.email })))
    )
  );
  return perUser.flat().sort((a, b) => b.id - a.id);
}
