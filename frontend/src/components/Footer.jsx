import "../styles/footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        <strong>Movie<span>Book</span></strong> · Book your favourite seat in seconds
      </p>
      <p>© {new Date().getFullYear()} MovieBook. All rights reserved.</p>
    </footer>
  );
}