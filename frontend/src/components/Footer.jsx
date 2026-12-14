import { Link } from "react-router-dom";
import "../styles/footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="logo">MOVIE<span>BOOK</span></div>
          <p className="footer-tagline">
            Pick a film, pick a seat, grab the popcorn. Your next movie night is a few clicks away.
          </p>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/movies">Now Showing</Link></li>
            <li><Link to="/my-bookings">My Bookings</Link></li>
          </ul>
        </div>
        <div>
          <h4>Account</h4>
          <ul>
            <li><Link to="/login">Login</Link></li>
            <li><Link to="/register">Create account</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MovieBook. All rights reserved.</span>
        <span>Flat Rs 150 per ticket · Hyderabad</span>
      </div>
    </footer>
  );
}
