
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getEvents, createHold, confirmBooking } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./EventDetails.css";

function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState(1);
  const [hold, setHold] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [lastConfirmed, setLastConfirmed] = useState(null);

  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const data = await getEvents();
        const selectedEvent = data.events?.find(
          (item) => item.id === eventId
        );

        if (!selectedEvent) {
          setError("Event not found.");
        } else {
          setEvent(selectedEvent);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [eventId]);

  useEffect(() => {
    if (!hold) return;

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (new Date(hold.expiresAt).getTime() - Date.now()) / 1000
        )
      );

      setSecondsLeft(remaining);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);
  }, [hold]);

  const handleReserve = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setError("");
    setMessage("");

    try {
      const data = await createHold(event.id, Number(seats));

      setHold(data.hold);
      setIdempotencyKey(crypto.randomUUID());
      setMessage("Your seats are temporarily reserved!");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmBooking = async () => {
    if (!hold || secondsLeft <= 0 || !idempotencyKey) return;

    setBookingLoading(true);
    setError("");

    try {
      const data = await confirmBooking(hold.id, idempotencyKey);

      setLastConfirmed({
        holdId: hold.id,
        idempotencyKey,
        booking: data.booking,
      });

      setHold(null);
      setMessage("Booking confirmed successfully! 🎉");

      try {
        const updatedData = await getEvents();
        const updatedEvent = updatedData.events?.find(
          (item) => item.id === eventId
        );

        if (updatedEvent) setEvent(updatedEvent);
      } catch (refreshError) {
        console.error("Availability refresh failed:", refreshError);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  const handleRetryTest = async () => {
    if (!lastConfirmed) return;

    setBookingLoading(true);
    setError("");

    try {
      const retryData = await confirmBooking(
        lastConfirmed.holdId,
        lastConfirmed.idempotencyKey
      );

      if (retryData.booking?.id === lastConfirmed.booking?.id) {
        setMessage(
          "G3 PASSED! Retry returned the same booking. No duplicate created! 🎉"
        );
      } else {
        setError("G3 test needs investigation. Booking IDs did not match.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return <div className="details-loading">Loading event details...</div>;
  }

  if (!event) {
    return (
      <div className="details-loading">
        {error || "Event not found."}
        <button onClick={() => navigate("/events")}>Back to Events</button>
      </div>
    );
  }

  return (
    <div className="details-page">
      <nav className="details-navbar">
        <h2>EventEase<span>.</span></h2>
        <button onClick={() => navigate("/events")}>
          ← Back to Events
        </button>
      </nav>

      <section className="details-hero">
        <span className="details-tag">YOUR NEXT EXPERIENCE</span>
        <h1>{event.name}</h1>
        <p>Get ready for an unforgettable experience!</p>
      </section>

      <main className="details-content">
        <section className="event-information">
          <h2>About This Event</h2>
          <p>{event.description || "Join us for an exciting event!"}</p>

          <div className="event-facts">
            <div className="fact-box">
              <span>📍 Venue</span>
              <strong>{event.venue || "Not specified"}</strong>
            </div>

            <div className="fact-box">
              <span>📅 Event Date</span>
              <strong>
                {event.eventDate
                  ? new Date(event.eventDate).toLocaleString()
                  : "Not specified"}
              </strong>
            </div>
          </div>

          <div className="availability-card">
            <span>Available Seats</span>
            <strong>{event.availableSeats}</strong>
            <small>out of {event.capacity} total seats</small>
          </div>
        </section>

        <section className="booking-card">
          <div className="booking-card-heading">
            <span>🎟️</span>
            <h2>Reserve Your Seats</h2>
          </div>

          <p>Select how many seats you want to reserve.</p>

          <label htmlFor="seatCount">Number of Seats</label>
          <input
            id="seatCount"
            type="number"
            min="1"
            max={event.availableSeats}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            disabled={Boolean(hold)}
          />

          {!hold && (
            <button
              className="reserve-button"
              onClick={handleReserve}
              disabled={
                event.availableSeats <= 0 ||
                Number(seats) < 1 ||
                Number(seats) > event.availableSeats
              }
            >
              Reserve Seats →
            </button>
          )}

          {hold && (
            <div className="hold-panel">
              <h3>⏳ Seats Temporarily Reserved!</h3>
              <p>Complete your booking before the timer expires.</p>

              <div className="countdown">
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                {String(secondsLeft % 60).padStart(2, "0")}
              </div>

              <button
                className="confirm-button"
                onClick={handleConfirmBooking}
                disabled={secondsLeft <= 0 || bookingLoading}
              >
                {bookingLoading ? "Confirming..." : "Confirm Booking"}
              </button>

              {secondsLeft <= 0 && (
                <p className="expired-message">
                  Your hold has expired. Please refresh the event.
                </p>
              )}
            </div>
          )}

          {lastConfirmed && !hold && (
            <button
              className="confirm-button"
              onClick={handleRetryTest}
              disabled={bookingLoading}
            >
              {bookingLoading ? "Testing..." : "Test G3: Retry Same Request"}
            </button>
          )}

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}
        </section>
      </main>
    </div>
  );
}

export default EventDetails;