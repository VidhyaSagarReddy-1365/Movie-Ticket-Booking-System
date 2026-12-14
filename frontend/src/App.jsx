import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import ScrollToTop from "./components/ScrollToTop";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Movies from "./pages/Movies";
import MovieDetails from "./pages/MovieDetails";
import ShowSelection from "./pages/ShowSelection";
import SeatSelection from "./pages/SeatSelection";
import BookingConfirmation from "./pages/BookingConfirmation";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageMovies from "./pages/admin/ManageMovies";
import ManageTheatres from "./pages/admin/ManageTheatres";
import ManageShows from "./pages/admin/ManageShows";
import ViewBookings from "./pages/admin/ViewBookings";
import NotFound from "./pages/NotFound";

const customer = (page) => <ProtectedRoute>{page}</ProtectedRoute>;
const admin = (page) => <AdminRoute>{page}</AdminRoute>;

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/movies/:id" element={<MovieDetails />} />
          <Route path="/shows/:movieId" element={customer(<ShowSelection />)} />
          <Route path="/seats/:showId" element={customer(<SeatSelection />)} />
          <Route path="/booking/:id" element={customer(<BookingConfirmation />)} />
          <Route path="/my-bookings" element={customer(<MyBookings />)} />
          <Route path="/admin" element={admin(<AdminDashboard />)} />
          <Route path="/admin/movies" element={admin(<ManageMovies />)} />
          <Route path="/admin/theatres" element={admin(<ManageTheatres />)} />
          <Route path="/admin/shows" element={admin(<ManageShows />)} />
          <Route path="/admin/bookings" element={admin(<ViewBookings />)} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}