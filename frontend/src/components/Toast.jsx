import { useEffect } from "react";

/** Small notification at the bottom of the screen. Disappears after 3.5s. */
export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className={`toast toast-${type}`} role={type === "error" ? "alert" : "status"}>
      {type === "error" ? "⚠️ " : "✅ "}
      {message}
    </div>
  );
}
