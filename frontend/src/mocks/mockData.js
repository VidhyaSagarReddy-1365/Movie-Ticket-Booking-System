/**
 * In-memory mock database used when VITE_USE_MOCK=true.
 *
 * The services in src/services read AND mutate this object, so the demo
 * behaves like a real backend: booking a seat marks it booked, cancelling
 * frees it, admin create/update/delete changes the lists.
 *
 * The state is saved to localStorage so a page refresh keeps your bookings.
 * It resets automatically on a new day (so show dates stay current).
 */

const STORAGE_KEY = "moviebook_mock_db_v2"; // bump when the seed data changes
export const TICKET_PRICE = 150;
export const SHOW_TIMES = ["10:00", "14:00", "18:00", "21:30"];
export const SEAT_ROWS = ["A", "B", "C"];
export const SEATS_PER_ROW = 10;

const movies = [
  { id: 1, title: "Interstellar", genre: "Sci-Fi", language: "English", durationMinutes: 169, rating: 8.7,
    description: "A team of explorers travels through a wormhole in space in an attempt to ensure humanity's survival.",
    posterGradient: ["#0f2027", "#2c5364"], posterEmoji: "🪐" },
  { id: 2, title: "Inception", genre: "Thriller", language: "English", durationMinutes: 148, rating: 8.8,
    description: "A thief who steals corporate secrets through dream-sharing is given the inverse task of planting an idea.",
    posterGradient: ["#232526", "#7f5a83"], posterEmoji: "🌀" },
  { id: 3, title: "Avatar: The Way of Water", genre: "Adventure", language: "English", durationMinutes: 192, rating: 7.6,
    description: "Jake Sully and Neytiri's family explore the oceans of Pandora while facing an old threat.",
    posterGradient: ["#00c6ff", "#0047ab"], posterEmoji: "🌊" },
  { id: 4, title: "Dune: Part Two", genre: "Sci-Fi", language: "English", durationMinutes: 166, rating: 8.5,
    description: "Paul Atreides unites with the Fremen while on a path of revenge against those who destroyed his family.",
    posterGradient: ["#c79a4b", "#5b2c06"], posterEmoji: "🏜️" },
  { id: 5, title: "The Dark Knight", genre: "Action", language: "English", durationMinutes: 152, rating: 9.0,
    description: "Batman faces the Joker, a criminal mastermind who wants to plunge Gotham into anarchy.",
    posterGradient: ["#141e30", "#243b55"], posterEmoji: "🦇" },
  { id: 6, title: "Oppenheimer", genre: "Drama", language: "English", durationMinutes: 180, rating: 8.4,
    description: "The story of J. Robert Oppenheimer and his role in the development of the atomic bomb.",
    posterGradient: ["#f12711", "#3a0b05"], posterEmoji: "💥" },
  { id: 7, title: "Parasite", genre: "Thriller", language: "Korean", durationMinutes: 132, rating: 8.5,
    description: "Greed and class discrimination threaten the newly formed bond between two very different families.",
    posterGradient: ["#3d4e3a", "#11160f"], posterEmoji: "🪨" },
  { id: 8, title: "Across the Spider-Verse", genre: "Animation", language: "English", durationMinutes: 140, rating: 8.6,
    description: "Miles Morales is catapulted across the Multiverse, where he meets a team of Spider-People.",
    posterGradient: ["#ff0080", "#3a1c71"], posterEmoji: "🕷️" },
  // New releases. Genre, duration and description are sample data the admin can edit; no rating yet.
  { id: 9, title: "Avengers: Doomsday", genre: "Action/Sci-Fi", language: "English", durationMinutes: 150, rating: null,
    description: "A scattered team of heroes must find a way to stand together again when a powerful enemy threatens every world they protect.",
    posterGradient: ["#b31217", "#1a1a40"], posterEmoji: "🛡️" },
  { id: 10, title: "Dune: Part Three", genre: "Sci-Fi/Adventure", language: "English", durationMinutes: 160, rating: null,
    description: "The desert saga moves into a new chapter as old alliances crack and the struggle for a vast empire reaches its next generation.",
    posterGradient: ["#e0a458", "#3b1f0b"], posterEmoji: "🌪️" },
  { id: 11, title: "Vrushakarma", genre: "Action/Thriller", language: "Telugu", durationMinutes: 145, rating: null,
    description: "A determined outsider is drawn into a dangerous fight over land, loyalty and revenge in a town that has learned to live in fear.",
    posterGradient: ["#ff512f", "#2b0a0a"], posterEmoji: "🔥" },
];

const theatres = [
  { id: 1, name: "PVR Nexus Mall", city: "Hyderabad", location: "Kukatpally" },
  { id: 2, name: "INOX GVK One", city: "Hyderabad", location: "Banjara Hills" },
  { id: 3, name: "Cinepolis Mantra Mall", city: "Hyderabad", location: "Attapur" },
];

/** "YYYY-MM-DD" for today + offset days (local time). */
export function dateFromToday(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function buildShows() {
  const shows = [];
  let id = 1;
  for (const movie of movies) {
    for (const theatre of theatres) {
      for (let day = 0; day < 3; day++) {
        for (const time of SHOW_TIMES) {
          shows.push({ id: id++, movieId: movie.id, theatreId: theatre.id, showDate: dateFromToday(day), showTime: time });
        }
      }
    }
  }
  return shows;
}

function buildInitialDb() {
  const shows = buildShows();
  const db = {
    createdOn: dateFromToday(0),
    seededShowCount: shows.length,
    movies: structuredClone(movies),
    theatres: structuredClone(theatres),
    shows,
    users: [
      { id: 1, name: "Rahul Sharma", email: "rahul@test.com", role: "CUSTOMER" },
      { id: 2, name: "Admin", email: "admin@test.com", role: "ADMIN" },
    ],
    bookings: [],
    nextIds: { movie: 12, theatre: 4, show: shows.length + 1, user: 3, booking: 1 },
  };

  // A few starter bookings for Rahul so "My Bookings" and admin views are not empty.
  const seed = [
    { showId: 1, seatNumber: "B5", status: "CONFIRMED" },
    { showId: 14, seatNumber: "A3", status: "CONFIRMED" },
    { showId: 40, seatNumber: "C8", status: "CANCELLED" },
  ];
  for (const s of seed) {
    db.bookings.push({
      id: db.nextIds.booking++,
      userId: 1,
      showId: s.showId,
      seatId: seatIdFor(s.showId, s.seatNumber),
      seatNumber: s.seatNumber,
      amount: TICKET_PRICE,
      status: s.status,
      bookedAt: new Date().toISOString(),
    });
  }
  return db;
}

function loadDb() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.createdOn === dateFromToday(0)) return saved;
  } catch {
    /* corrupt storage: start fresh */
  }
  return buildInitialDb();
}

export const db = loadDb();

/** Persist the mock database after every mutation. */
export function saveDb() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

/* ---------- Seats ----------
 * Seats are not stored. Each show has 30 seats (A1..C10); a seat's id is
 * showId * 100 + its index. A seat is booked if it is "pre-booked" (a fixed
 * pseudo-random pattern) or has a CONFIRMED booking.
 */
export function seatIdFor(showId, seatNumber) {
  const row = SEAT_ROWS.indexOf(seatNumber[0]);
  const num = Number(seatNumber.slice(1));
  return showId * 100 + row * SEATS_PER_ROW + num;
}

/** A few seats look "taken" on the seeded demo shows; shows an admin creates start fully free. */
function isPreBooked(showId, index) {
  return showId <= (db.seededShowCount ?? 0) && (showId * 7 + index * 13) % 9 === 0;
}

export function seatsForShow(showId) {
  const seats = [];
  SEAT_ROWS.forEach((row, r) => {
    for (let n = 1; n <= SEATS_PER_ROW; n++) {
      const index = r * SEATS_PER_ROW + n;
      const id = showId * 100 + index;
      const takenByBooking = db.bookings.some((b) => b.seatId === id && b.status === "CONFIRMED");
      seats.push({ id, showId, seatNumber: `${row}${n}`, booked: isPreBooked(showId, index) || takenByBooking });
    }
  });
  return seats;
}

/* ---------- Helpers that make mock calls feel like HTTP ---------- */

/** Resolve with a deep copy after a short delay (so loaders are visible). */
export function respond(data, ms = 350) {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(data)), ms));
}

/** Reject with an axios-shaped error, so getErrorMessage works the same. */
export function fail(status, message, ms = 350) {
  return new Promise((_, reject) =>
    setTimeout(() => reject({ response: { status, data: { message } } }), ms)
  );
}

/** Enrich a show with its movie and theatre names (like the backend DTO). */
export function showView(show) {
  const movie = db.movies.find((m) => m.id === show.movieId);
  const theatre = db.theatres.find((t) => t.id === show.theatreId);
  return {
    ...show,
    movieTitle: movie?.title ?? "Unknown movie",
    theatreName: theatre?.name ?? "Unknown theatre",
    city: theatre?.city ?? "",
    location: theatre?.location ?? "",
    price: TICKET_PRICE,
    totalSeats: SEAT_ROWS.length * SEATS_PER_ROW,
    availableSeats: seatsForShow(show.id).filter((seat) => !seat.booked).length,
  };
}

/** Enrich a booking with show, movie, theatre and user details. */
export function bookingView(booking) {
  const show = db.shows.find((s) => s.id === booking.showId);
  const user = db.users.find((u) => u.id === booking.userId);
  const movie = show && db.movies.find((m) => m.id === show.movieId);
  return {
    ...booking,
    ...(show ? showView(show) : { movieTitle: "Removed show", theatreName: "—" }),
    id: booking.id,
    posterGradient: movie?.posterGradient,
    posterEmoji: movie?.posterEmoji,
    userName: user?.name ?? "Unknown",
    userEmail: user?.email ?? "",
  };
}
