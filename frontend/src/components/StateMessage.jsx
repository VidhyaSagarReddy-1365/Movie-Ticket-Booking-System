/** Friendly empty / error state block with an optional action button. */
export default function StateMessage({ icon = "🍿", title, text, action }) {
  return (
    <div className="state" role="status">
      <div className="state-icon" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
