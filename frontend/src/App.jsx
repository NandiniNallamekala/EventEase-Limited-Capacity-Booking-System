
import MyHolds from "./pages/MyHolds";
import EventDetails from "./pages/EventDetails";
import OrganiserDashboard from "./pages/OrganiserDashboard";
import ChangePassword from "./pages/ChangePassword";

import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Events from "./pages/Events";
import MyBookings from "./pages/MyBookings";

import "./AppRoutes.css";

function Home() {
  return (
    <div className="home-container">
      <h1>Welcome to EventEase</h1>

      <p>
        Discover events. Reserve your seats. Enjoy the experience!
      </p>

      <div className="home-buttons">
        <Link to="/login">Login</Link>
        <Link to="/signup">Create Account</Link>
        <Link to="/events">Explore Events</Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:eventId" element={<EventDetails />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/my-holds" element={<MyHolds />} />

        <Route
          path="/change-password"
          element={<ChangePassword />}
        />

        <Route
          path="/organiser-dashboard"
          element={<OrganiserDashboard />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
