import { useCallback, useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import Modal, { ConfirmModal } from "../../components/Modal";
import Toast from "../../components/Toast";
import StateMessage from "../../components/StateMessage";
import { posterStyle, formatDuration } from "../../utils/format";
import { getMovies, createMovie, updateMovie, deleteMovie } from "../../services/movieService";
import { getErrorMessage, USE_MOCK } from "../../services/api";

const EMPTY_FORM = {
  title: "", genre: "", language: "English", durationMinutes: "", rating: "",
  description: "", posterUrl: "", posterEmoji: "🎬", gradientFrom: "#2b1d0e", gradientTo: "#7a1f2b",
};

function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = "Title is required.";
  if (!form.genre.trim()) errors.genre = "Genre is required.";
  if (!form.language.trim()) errors.language = "Language is required.";
  if (!(Number(form.durationMinutes) > 0)) errors.durationMinutes = "Enter a duration in minutes.";
  const rating = Number(form.rating);
  // Rating is optional (the real backend does not store it yet)
  if (form.rating !== "" && (rating < 0 || rating > 10)) errors.rating = "Rating must be between 0 and 10.";
  if (form.description.length > 2000) errors.description = "Description must be at most 2000 characters.";
  if (form.posterUrl.trim() && !/^https?:\/\/\S+$/i.test(form.posterUrl.trim())) errors.posterUrl = "Poster URL must start with http:// or https://";
  return errors;
}

export default function ManageMovies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [editing, setEditing] = useState(null); // null = closed, {} = new, movie = edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const load = useCallback(() => {
    return getMovies()
      .then(setMovies)
      .catch((err) => setError(getErrorMessage(err, "Could not load movies.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openForm = (movie = {}) => {
    setEditing(movie);
    setErrors({});
    setForm(
      movie.id
        ? {
            ...EMPTY_FORM,
            ...movie,
            rating: movie.rating ?? "",
            posterUrl: movie.posterUrl ?? "",
            description: movie.description ?? "",
            gradientFrom: movie.posterGradient?.[0] || EMPTY_FORM.gradientFrom,
            gradientTo: movie.posterGradient?.[1] || EMPTY_FORM.gradientTo,
          }
        : EMPTY_FORM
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
      title: form.title.trim(),
      genre: form.genre.trim(),
      language: form.language.trim(),
      durationMinutes: Number(form.durationMinutes),
      rating: form.rating === "" ? null : Number(form.rating),
      description: form.description.trim(),
      posterUrl: form.posterUrl.trim() || null,
      posterEmoji: form.posterEmoji || "🎬",
      posterGradient: [form.gradientFrom, form.gradientTo],
    };

    setSaving(true);
    try {
      if (editing.id) await updateMovie(editing.id, payload);
      else await createMovie(payload);
      setToast({ message: `"${payload.title}" ${editing.id ? "updated" : "added"}.`, type: "success" });
      setEditing(null);
      await load();
    } catch (err) {
      setErrors({ form: getErrorMessage(err, "Could not save the movie.") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteMovie(toDelete.id);
      setToast({ message: `"${toDelete.title}" deleted.`, type: "success" });
      setToDelete(null);
      await load();
    } catch (err) {
      // e.g. 409 "Cannot delete ... Delete its shows first." from the backend
      setToDelete(null);
      setToast({ message: getErrorMessage(err, "Could not delete the movie."), type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const closeToast = useCallback(() => setToast((t) => ({ ...t, message: "" })), []);
  const visible = movies.filter((m) => m.title.toLowerCase().includes(search.trim().toLowerCase()));

  const input = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={`movie-${name}`}>{label}</label>
      <input id={`movie-${name}`} name={name} className={`input ${errors[name] ? "invalid" : ""}`}
        value={form[name]} onChange={handleChange} {...props} />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <AdminLayout
      title={<>Manage <span>Movies</span></>}
      subtitle="Add, edit or remove movies from the catalogue."
      actions={<button className="btn btn-primary" onClick={() => openForm()}>+ Add movie</button>}
    >
      {error ? (
        <StateMessage icon="📡" title="Couldn't load movies" text={error} />
      ) : (
        <div className="panel">
          <div className="panel-head">
            <h2>{loading ? "Loading..." : `${visible.length} movies`}</h2>
            <div className="toolbar">
              <input type="search" className="input" placeholder="Search by title..." value={search}
                onChange={(e) => setSearch(e.target.value)} aria-label="Search movies" />
            </div>
          </div>
          {loading ? (
            <div style={{ padding: 20 }}><div className="skeleton" style={{ height: 240 }} /></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Movie</th><th>Genre</th><th>Language</th><th>Duration</th><th>Rating</th><th /></tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <tr><td colSpan={6} className="table-empty">No movies found. Add your first one!</td></tr>
                  ) : (
                    visible.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <div className="cell-title">
                            <span className="cell-thumb" style={posterStyle(m)} aria-hidden="true">{m.posterEmoji}</span>
                            {m.title}
                          </div>
                        </td>
                        <td><span className="chip">{m.genre}</span></td>
                        <td>{m.language}</td>
                        <td>{formatDuration(m.durationMinutes)}</td>
                        <td style={{ color: "var(--gold)", fontWeight: 700 }}>{m.rating != null ? `★ ${m.rating}` : "—"}</td>
                        <td>
                          <div className="cell-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openForm(m)} aria-label={`Edit ${m.title}`}>Edit</button>
                            <button className="btn btn-outline btn-sm" onClick={() => setToDelete(m)} aria-label={`Delete ${m.title}`}>Delete</button>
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
        <Modal title={editing.id ? "Edit movie" : "Add movie"} onClose={() => !saving && setEditing(null)}>
          <form onSubmit={handleSave} noValidate style={{ marginTop: 12 }}>
            {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
            {input("title", "Title", { placeholder: "e.g. Interstellar", autoFocus: true })}
            <div className="form-row">
              {input("genre", "Genre", { placeholder: "Sci-Fi" })}
              {input("language", "Language")}
            </div>
            <div className="form-row">
              {input("durationMinutes", "Duration (minutes)", { type: "number", min: 1 })}
              {/* rating and poster art exist only in mock mode: the backend has no columns for them */}
              {USE_MOCK && input("rating", "Rating (0-10)", { type: "number", min: 0, max: 10, step: 0.1 })}
            </div>
            <div className="form-group">
              <label htmlFor="movie-description">Description</label>
              <textarea id="movie-description" name="description" className={`input ${errors.description ? "invalid" : ""}`}
                value={form.description} onChange={handleChange} maxLength={2000} />
              {errors.description && <span className="field-error">{errors.description}</span>}
            </div>
            {input("posterUrl", "Poster URL (optional)", { type: "url", placeholder: "https://example.com/poster.jpg" })}
            {USE_MOCK && (
              <div className="form-row">
                {input("posterEmoji", "Poster emoji", { maxLength: 4 })}
                <div className="form-group">
                  <label>Poster colours</label>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input type="color" name="gradientFrom" value={form.gradientFrom} onChange={handleChange} aria-label="Gradient start colour" />
                    <input type="color" name="gradientTo" value={form.gradientTo} onChange={handleChange} aria-label="Gradient end colour" />
                    <span className="cell-thumb" style={{ background: `linear-gradient(160deg, ${form.gradientFrom}, ${form.gradientTo})` }} aria-hidden="true">
                      {form.posterEmoji}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner" aria-hidden="true" />}
                {saving ? "Saving..." : editing.id ? "Save changes" : "Add movie"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmModal
          title="Delete movie?"
          message={`"${toDelete.title}" will be removed. Movies that still have shows cannot be deleted: delete their shows first.`}
          confirmLabel="Delete movie"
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
