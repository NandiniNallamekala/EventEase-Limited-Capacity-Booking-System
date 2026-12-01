
import { useEffect, useState } from "react";
import { getEvents } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "./Events.css";

function Events() {
  const { isAuthenticated, user, logout } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const data = await getEvents();
        setEvents(data.events || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  return (
    <div className="events-page">

      {/* NAVBAR */}
      <nav className="events-navbar">
        <h2>EventEase<span>.</span></h2>

        <div className="navbar-actions">
          <span className="live-label">● Live Events</span>

          {isAuthenticated ? (
            <>
              <span className="welcome-user">
                Hi, {user?.name} 👋
              </span>

              <Link to="/my-bookings" className="nav-link">
                My Bookings 🎟️
              </Link>

              <Link to="/my-holds" className="nav-link">
                My Holds ⏳
              </Link>

              <Link to="/change-password" className="nav-link">
                Change Password 🔐
              </Link>

              <button
                className="logout-button"
                onClick={logout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>

              <Link to="/signup" className="nav-link">
                Sign Up
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="events-hero">
        <p className="hero-tag">
          YOUR EXPERIENCE STARTS HERE
        </p>

        <h1>Discover Amazing Events</h1>

        <p>Find your next experience. Reserve your seat.</p>
      </section>

      {/* MAIN EVENTS SECTION */}
      <main className="events-main">

        <h2>Explore Events</h2>

        <p className="section-subtitle">
          Discover exciting events and book your seats!
        </p>

        {/* BOOKING INSTRUCTIONS */}
        <div className="login-instruction">
          <h3>🔐 Booking Instructions</h3>

          {isAuthenticated ? (
            <p>
              ✅ You are logged in! You can now select an
              event and reserve your seats.
            </p>
          ) : (
            <p>
              ⚠️ Please <Link to="/login">Login</Link> or{" "}
              <Link to="/signup">Create an Account</Link> before
              booking seats. Seat booking is available only
              to registered and logged-in users.
            </p>
          )}
        </div>

        {loading && <p>Loading events...</p>}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {!loading && !error && events.length === 0 && (
          <p>No events available right now.</p>
        )}

        {/* EVENT CARDS */}
        <div className="events-grid">

          {events.map((event) => (
            <article className="event-card" key={event.id}>

              <div className="event-banner">
                <span className="event-category">
                  TECHNOLOGY
                </span>

                <span className="event-icon">✦</span>
              </div>

              <div className="event-content">

                <h3>{event.name}</h3>

                <p className="event-description">
                  {event.description ||
                    "Join us for an exciting event!"}
                </p>

                <div className="event-info">
                  <p>
                    📍 {event.venue || "Venue not specified"}
                  </p>

                  <p>
                    📅 {event.eventDate
                      ? new Date(
                          event.eventDate
                        ).toLocaleDateString()
                      : "Date not specified"}
                  </p>
                </div>

                <div className="seat-details">
                  <div>
                    <span>Total Capacity</span>
                    <strong>{event.capacity}</strong>
                  </div>

                  <div>
                    <span>Available Seats</span>
                    <strong className="available-count">
                      {event.availableSeats}
                    </strong>
                  </div>
                </div>

                {event.availableSeats <= 0 ? (
                  <button className="book-button" disabled>
                    Sold Out
                  </button>
                ) : isAuthenticated ? (
                  <Link
                    to={`/events/${event.id}`}
                    className="book-button"
                  >
                    Book Seats →
                  </Link>
                ) : (
                  <button
                    className="book-button"
                    disabled
                    title="Please login to book seats"
                  >
                    Login Required 🔒
                  </button>
                )}

              </div>
            </article>
          ))}

        </div>
      </main>
    </div>
  );
}

export default Events;

