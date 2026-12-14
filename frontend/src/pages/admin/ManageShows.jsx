import { useCallback, useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import Modal, { ConfirmModal } from "../../components/Modal";
import Toast from "../../components/Toast";
import StateMessage from "../../components/StateMessage";
import { getAllShows, createShow, updateShow, deleteShow } from "../../services/showService";
import { getMovies } from "../../services/movieService";
import { getTheatres } from "../../services/theatreService";
import { getErrorMessage } from "../../services/api";
import { formatDate, formatTime, todayISO, isPastShow } from "../../utils/format";

const EMPTY_FORM = { movieId: "", theatreId: "", showDate: "", showTime: "18:00" };

/** Half-hour slots from 08:00 to 23:30 for the time dropdown. */
const TIME_SLOTS = Array.from({ length: 32 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

/** Today plus the next 13 days for the date dropdown. */
function upcomingDates(count = 14) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

function validate(form) {
  const errors = {};
  if (!form.movieId) errors.movieId = "Pick a movie.";
  if (!form.theatreId) errors.theatreId = "Pick a theatre.";
  if (!form.showDate) errors.showDate = "Pick a date.";
  if (!form.showTime) errors.showTime = "Pick a time.";
  if (form.showDate && form.showTime && isPastShow(form.showDate, form.showTime)) {
    errors.showTime = "That date and time has already passed.";
  }
  return errors;
}

/** Keep the value being edited in the list even if it is outside the usual options. */
const withCurrent = (options, current) => (current && !options.includes(current) ? [current, ...options] : options);

export default function ManageShows() {
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [movieFilter, setMovieFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const [editing, setEditing] = useState(null); // null = closed, {} = new, show = edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const load = useCallback(() => {
    return Promise.all([getAllShows(), getMovies(), getTheatres()])
      .then(([showData, movieData, theatreData]) => {
        setShows(showData);
        setMovies(movieData);
        setTheatres(theatreData);
      })
      .catch((err) => setError(getErrorMessage(err, "Could not load shows.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openForm = (show = {}) => {
    setEditing(show);
    setErrors({});
    setForm(
      show.id
        ? { movieId: String(show.movieId), theatreId: String(show.theatreId), showDate: show.showDate, showTime: show.showTime }
        : { ...EMPTY_FORM, showDate: todayISO() }
    );
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      movieId: Number(form.movieId),
      theatreId: Number(form.theatreId),
      showDate: form.showDate,
      showTime: form.showTime,
    };
    setSaving(true);
    try {
      if (editing.id) await updateShow(editing.id, payload);
      else await createShow(payload);
      setToast({ message: `Show ${editing.id ? "updated" : "scheduled"}.`, type: "success" });
      setEditing(null);
      await load();
    } catch (err) {
      setErrors({ form: getErrorMessage(err, "Could not save the show.") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteShow(toDelete.id);
      setToast({ message: "Show deleted.", type: "success" });
      setToDelete(null);
      await load();
    } catch (err) {
      // e.g. 409 "Cannot delete ... Delete its shows first." from the backend
      setToDelete(null);
      setToast({ message: getErrorMessage(err, "Could not delete the show."), type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const closeToast = useCallback(() => setToast((t) => ({ ...t, message: "" })), []);

  const visible = shows
    .filter((s) => movieFilter === "ALL" || s.movieId === Number(movieFilter))
    .filter((s) => !dateFilter || s.showDate === dateFilter)
    .sort((a, b) => (a.showDate + a.showTime).localeCompare(b.showDate + b.showTime));

  const select = (name, label, options) => (
    <div className="form-group">
      <label htmlFor={`show-${name}`}>{label}</label>
      <select id={`show-${name}`} name={name} className={`input ${errors[name] ? "invalid" : ""}`} value={form[name]} onChange={handleChange}>
        <option value="">Select...</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <AdminLayout
      title={<>Manage <span>Shows</span></>}
      subtitle="Schedule which movie plays where and when."
      actions={
        <button className="btn btn-primary" onClick={() => openForm()} disabled={loading || !movies.length || !theatres.length}>
          + Add show
        </button>
      }
    >
      {error ? (
        <StateMessage icon="📡" title="Couldn't load shows" text={error} />
      ) : (
        <div className="panel">
          <div className="panel-head">
            <h2>{loading ? "Loading..." : `${visible.length} shows`}</h2>
            <div className="toolbar">
              <select className="input" value={movieFilter} onChange={(e) => setMovieFilter(e.target.value)} aria-label="Filter by movie">
                <option value="ALL">All movies</option>
                {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
              <input type="date" className="input" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} aria-label="Filter by date" />
              {(movieFilter !== "ALL" || dateFilter) && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setMovieFilter("ALL"); setDateFilter(""); }}>Clear</button>
              )}
            </div>
          </div>
          {loading ? (
            <div style={{ padding: 20 }}><div className="skeleton" style={{ height: 240 }} /></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>ID</th><th>Movie</th><th>Theatre</th><th>Date</th><th>Time</th><th /></tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <tr><td colSpan={6} className="table-empty">No shows match. Try clearing the filters or add a show.</td></tr>
                  ) : (
                    visible.map((s) => (
                      <tr key={s.id}>
                        <td>#{s.id}</td>
                        <td style={{ fontWeight: 600 }}>{s.movieTitle}</td>
                        <td>{s.theatreName}</td>
                        <td>{formatDate(s.showDate)}</td>
                        <td><span className="chip">{formatTime(s.showTime)}</span></td>
                        <td>
                          <div className="cell-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openForm(s)} aria-label={`Edit show ${s.id}`}>Edit</button>
                            <button className="btn btn-outline btn-sm" onClick={() => setToDelete(s)} aria-label={`Delete show ${s.id}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? "Edit show" : "Add show"} onClose={() => !saving && setEditing(null)}>
          <form onSubmit={handleSave} noValidate style={{ marginTop: 12 }}>
            {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
            {select("movieId", "Movie", movies.map((m) => ({ id: m.id, label: m.title })))}
            {select("theatreId", "Theatre", theatres.map((t) => ({ id: t.id, label: `${t.name}, ${t.city}` })))}
            <div className="form-row">
              {select("showDate", "Date", withCurrent(upcomingDates(), form.showDate).map((d) => ({ id: d, label: formatDate(d) })))}
              {select("showTime", "Time", withCurrent(TIME_SLOTS, form.showTime).map((t) => ({ id: t, label: formatTime(t) })))}
            </div>
            <p className="cell-muted">Each new show gets 30 seats (rows A-C, 1-10). Shows with active bookings cannot be edited.</p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner" aria-hidden="true" />}
                {saving ? "Saving..." : editing.id ? "Save changes" : "Add show"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmModal
          title="Delete show?"
          message={`${toDelete.movieTitle} at ${toDelete.theatreName} on ${formatDate(toDelete.showDate)}, ${formatTime(toDelete.showTime)} will be removed.`}
          confirmLabel="Delete show"
          cancelLabel="Cancel"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}

      <Toast message={toast.message} type={toast.type} onClose={closeToast} />
    </AdminLayout>
  );
}
