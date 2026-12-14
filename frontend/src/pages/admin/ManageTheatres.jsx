import { useCallback, useEffect, useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import Modal, { ConfirmModal } from "../../components/Modal";
import Toast from "../../components/Toast";
import StateMessage from "../../components/StateMessage";
import { getTheatres, createTheatre, updateTheatre, deleteTheatre } from "../../services/theatreService";
import { getErrorMessage } from "../../services/api";

const EMPTY_FORM = { name: "", city: "Hyderabad", location: "" };

function validate(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = "Theatre name is required.";
  if (!form.city.trim()) errors.city = "City is required.";
  return errors;
}

export default function ManageTheatres() {
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(null); // null = closed, {} = new, theatre = edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ message: "", type: "success" });

  const load = useCallback(() => {
    return getTheatres()
      .then(setTheatres)
      .catch((err) => setError(getErrorMessage(err, "Could not load theatres.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openForm = (theatre = {}) => {
    setEditing(theatre);
    setErrors({});
    setForm(theatre.id ? { ...EMPTY_FORM, ...theatre } : EMPTY_FORM);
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

    const payload = { name: form.name.trim(), city: form.city.trim(), location: form.location.trim() };
    setSaving(true);
    try {
      if (editing.id) await updateTheatre(editing.id, payload);
      else await createTheatre(payload);
      setToast({ message: `${payload.name} ${editing.id ? "updated" : "added"}.`, type: "success" });
      setEditing(null);
      await load();
    } catch (err) {
      setErrors({ form: getErrorMessage(err, "Could not save the theatre.") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteTheatre(toDelete.id);
      setToast({ message: `${toDelete.name} deleted.`, type: "success" });
      setToDelete(null);
      await load();
    } catch (err) {
      // e.g. 409 "Cannot delete ... Delete its shows first." from the backend
      setToDelete(null);
      setToast({ message: getErrorMessage(err, "Could not delete the theatre."), type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  const closeToast = useCallback(() => setToast((t) => ({ ...t, message: "" })), []);

  const input = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={`theatre-${name}`}>{label}</label>
      <input id={`theatre-${name}`} name={name} className={`input ${errors[name] ? "invalid" : ""}`}
        value={form[name]} onChange={handleChange} {...props} />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <AdminLayout
      title={<>Manage <span>Theatres</span></>}
      subtitle="The cinemas where shows are screened."
      actions={<button className="btn btn-primary" onClick={() => openForm()}>+ Add theatre</button>}
    >
      {error ? (
        <StateMessage icon="📡" title="Couldn't load theatres" text={error} />
      ) : (
        <div className="panel">
          <div className="panel-head">
            <h2>{loading ? "Loading..." : `${theatres.length} theatres`}</h2>
          </div>
          {loading ? (
            <div style={{ padding: 20 }}><div className="skeleton" style={{ height: 160 }} /></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>ID</th><th>Name</th><th>Area</th><th>City</th><th /></tr>
                </thead>
                <tbody>
                  {theatres.length === 0 ? (
                    <tr><td colSpan={5} className="table-empty">No theatres yet. Add the first one!</td></tr>
                  ) : (
                    theatres.map((t) => (
                      <tr key={t.id}>
                        <td>#{t.id}</td>
                        <td><div className="cell-title"><span aria-hidden="true">🏛️</span> {t.name}</div></td>
                        <td>{t.location || <span className="cell-muted">—</span>}</td>
                        <td>{t.city}</td>
                        <td>
                          <div className="cell-actions">
                            <button className="btn btn-ghost btn-sm" onClick={() => openForm(t)} aria-label={`Edit ${t.name}`}>Edit</button>
                            <button className="btn btn-outline btn-sm" onClick={() => setToDelete(t)} aria-label={`Delete ${t.name}`}>Delete</button>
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
        <Modal title={editing.id ? "Edit theatre" : "Add theatre"} onClose={() => !saving && setEditing(null)}>
          <form onSubmit={handleSave} noValidate style={{ marginTop: 12 }}>
            {errors.form && <div className="alert alert-error" role="alert">{errors.form}</div>}
            {input("name", "Theatre name", { placeholder: "e.g. PVR Nexus Mall", autoFocus: true })}
            <div className="form-row">
              {input("location", "Area", { placeholder: "Kukatpally" })}
              {input("city", "City")}
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving && <span className="spinner" aria-hidden="true" />}
                {saving ? "Saving..." : editing.id ? "Save changes" : "Add theatre"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <ConfirmModal
          title="Delete theatre?"
          message={`${toDelete.name} will be removed. Theatres that still have shows cannot be deleted: delete their shows first.`}
          confirmLabel="Delete theatre"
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
