import { useEffect } from "react";

/** Generic modal dialog. Closes on Escape or a click on the dark backdrop. */
export default function Modal({ title, children, onClose, labelledBy = "modal-title" }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {title && <h2 id={labelledBy}>{title}</h2>}
        {children}
      </div>
    </div>
  );
}

/** Yes / no confirmation built on top of Modal. */
export function ConfirmModal({ title, message, confirmLabel = "Confirm", cancelLabel = "Keep it", danger = true, loading, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={loading ? () => {} : onCancel}>
      <p>{message}</p>
      <div className="modal-actions">
        <button className="btn btn-outline" onClick={onCancel} disabled={loading} autoFocus>
          {cancelLabel}
        </button>
        <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm} disabled={loading}>
          {loading && <span className="spinner" aria-hidden="true" />}
          {loading ? "Please wait..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
