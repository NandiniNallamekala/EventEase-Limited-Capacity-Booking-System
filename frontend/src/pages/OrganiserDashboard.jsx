
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createEvent } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./OrganiserDashboard.css";

function OrganiserDashboard() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    venue: "",
    eventDate: "",
    capacity: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  if (!isAuthenticated) {
    return (
      <div className="dashboard-message">
        <h2>Please login first 🔐</h2>
        <button onClick={() => navigate("/login")}>
          Go to Login
        </button>
      </div>
    );
  }

  if (user?.role !== "ORGANISER") {
    return (
      <div className="dashboard-message">
        <h2>Access Denied 🚫</h2>
        <p>Only organisers can access this dashboard.</p>
        <button onClick={() => navigate("/events")}>
          Explore Events
        </button>
      </div>
    );
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const eventData = {
        ...formData,
        capacity: Number(formData.capacity),
        eventDate: formData.eventDate
          ? new Date(formData.eventDate).toISOString()
          : null,
      };

      const result = await createEvent(eventData);

      setMessage(result.message || "Event created successfully! 🎉");

      setFormData({
        name: "",
        description: "",
        venue: "",
        eventDate: "",
        capacity: "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="organiser-dashboard">
      <nav className="dashboard-navbar">
        <h2>EventEase<span>.</span></h2>
        <button onClick={() => navigate("/events")}>
          Explore Events →
        </button>
      </nav>

      <section className="dashboard-hero">
        <p>ORGANISER CONTROL CENTRE</p>
        <h1>Welcome, {user?.name}! 👋</h1>
        <span>Create and manage exciting events with EventEase.</span>
      </section>

      <main className="dashboard-content">
        <div className="dashboard-heading">
          <h2>✨ Create a New Event</h2>
          <p>Fill in the details below to publish your event.</p>
        </div>

        {message && <div className="dashboard-success">{message}</div>}
        {error && <div className="dashboard-error">{error}</div>}

        <form className="event-form" onSubmit={handleSubmit}>
          <label>Event Name</label>
          <input
            type="text"
            name="name"
            placeholder="Enter event name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <label>Event Description</label>
          <textarea
            name="description"
            placeholder="Describe your event..."
            value={formData.description}
            onChange={handleChange}
            rows="4"
          />

          <label>Venue</label>
          <input
            type="text"
            name="venue"
            placeholder="Enter event venue"
            value={formData.venue}
            onChange={handleChange}
          />

          <label>Event Date and Time</label>
          <input
            type="datetime-local"
            name="eventDate"
            value={formData.eventDate}
            onChange={handleChange}
          />

          <label>Total Seat Capacity</label>
          <input
            type="number"
            name="capacity"
            placeholder="Enter total seats"
            min="1"
            value={formData.capacity}
            onChange={handleChange}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Creating Event..." : "🚀 Create Event"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default OrganiserDashboard;
