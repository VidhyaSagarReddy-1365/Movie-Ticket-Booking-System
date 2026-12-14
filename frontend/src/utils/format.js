/** "14:00" or "14:00:00" -> "02:00 PM" */
export function formatTime(time) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${String(hour12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "2026-12-14" -> Date at local midnight (avoids timezone shifts). */
function toLocalDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** "2026-12-14" -> "Mon, 14 Dec" */
export function formatDate(dateStr) {
  if (!dateStr) return "";
  return toLocalDate(dateStr).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

/** Parts for the date pills: { day: "MON", date: "14", month: "DEC", label: "Today" } */
export function datePillParts(dateStr) {
  const d = toLocalDate(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  return {
    day: d.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase(),
    date: d.getDate(),
    month: d.toLocaleDateString("en-IN", { month: "short" }).toUpperCase(),
    label: diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : "",
  };
}

/** true if the show starts in the past (cannot be booked any more). */
export function isPastShow(dateStr, time) {
  const [h, m] = time.split(":").map(Number);
  const start = toLocalDate(dateStr);
  start.setHours(h, m, 0, 0);
  return start < new Date();
}

export const formatPrice = (amount = 150) => `Rs ${amount}`;

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 169 -> "2h 49m" */
export function formatDuration(minutes) {
  if (!minutes) return "";
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** CSS background for a movie poster built from its two gradient colours. */
export function posterStyle(movie) {
  const [from, to] = movie.posterGradient || ["#2b1d0e", "#7a1f2b"];
  const gradient = `linear-gradient(160deg, ${from} 0%, ${to} 100%)`;
  // A poster URL (http/https only) is drawn over the gradient; the gradient shows if it fails to load.
  if (hasPosterImage(movie)) {
    return { background: `url("${encodeURI(movie.posterUrl)}") center / cover no-repeat, ${gradient}` };
  }
  return { background: gradient };
}

export const hasPosterImage = (movie) => /^https?:\/\//i.test(movie?.posterUrl || "");
