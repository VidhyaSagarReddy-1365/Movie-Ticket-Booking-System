/** Decorative left column shared by the Login and Register pages. */
const REEL = [
  ["🪐", "#0f2027", "#2c5364"],
  ["🦇", "#141e30", "#243b55"],
  ["🏜️", "#c79a4b", "#5b2c06"],
  ["🕷️", "#ff0080", "#3a1c71"],
];

export default function AuthSide({ title, highlight, text }) {
  return (
    <div className="auth-side">
      <span className="eyebrow">MovieBook</span>
      <h2 className="display">
        {title} <span>{highlight}</span>
      </h2>
      <p>{text}</p>
      <div className="auth-reel" aria-hidden="true">
        {REEL.map(([emoji, a, b], i) => (
          <span key={emoji} style={{ background: `linear-gradient(160deg, ${a}, ${b})`, animationDelay: `${i * 0.08}s` }}>
            {emoji}
          </span>
        ))}
      </div>
    </div>
  );
}
