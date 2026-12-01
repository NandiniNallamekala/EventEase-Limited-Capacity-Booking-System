
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyBookings, cancelBooking } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./MyBookings.css";

function MyBookings() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState(null);

  const fetchBookings = async () => {
    try {
      setError("");
      const data = await getMyBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    fetchBookings();
  }, [isAuthenticated, navigate]);

  const handleCancelClick = (bookingId) => {
    setSelectedBookingId(bookingId);
    setShowCancelModal(true);
  };

  const handleCloseModal = () => {
    if (cancellingId) return;

    setShowCancelModal(false);
    setSelectedBookingId(null);
  };

  const handleConfirmCancel = async () => {
    if (!selectedBookingId || cancellingId) return;

    const bookingId = selectedBookingId;

    setCancellingId(bookingId);
    setError("");
    setMessage("");

    try {
      await cancelBooking(bookingId);

      setBookings((previousBookings) =>
        previousBookings.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: "CANCELLED" }
            : booking
        )
      );

      setMessage("Booking cancelled successfully! 🎉");
    } catch (err) {
      setError(err.message);
      await fetchBookings();
    } finally {
      setCancellingId(null);
      setShowCancelModal(false);
      setSelectedBookingId(null);
    }
  };

  if (!isAuthenticated) {
    return <p>Please login to view your bookings.</p>;
  }

  const selectedBooking = bookings.find(
    (booking) => booking.id === selectedBookingId
  );

  return (
    <div className="my-bookings-page">

      <nav className="bookings-navbar">
        <h2>EventEase<span>.</span></h2>

        <button onClick={() => navigate("/events")}>
          ← Explore Events
        </button>
      </nav>

      <section className="bookings-hero">
        <p>YOUR EVENT JOURNEY</p>
        <h1>My Bookings 🎟️</h1>
        <span>All your event reservations in one place.</span>
      </section>

      <main className="bookings-main">

        <h2>Your Reservations</h2>

        {message && (
          <p className="booking-success">{message}</p>
        )}

        {error && (
          <p className="booking-error">{error}</p>
        )}

        {loading && <p>Loading your bookings...</p>}

        {!loading && !error && bookings.length === 0 && (
          <div className="empty-bookings">
            <h3>🎫 No Bookings Yet!</h3>
            <p>You haven't booked any events yet.</p>

            <button onClick={() => navigate("/events")}>
              Explore Events →
            </button>
          </div>
        )}

        <div className="bookings-grid">
          {bookings.map((booking) => (
            <article className="booking-card" key={booking.id}>

              <div className="booking-card-top">
                <span>🎟️ Event Booking</span>

                <span
                  className={
                    booking.status === "CONFIRMED"
                      ? "status-confirmed"
                      : "status-cancelled"
                  }
                >
                  {booking.status}
                </span>
              </div>

              <h3>
                {booking.event?.name || "Event"}
              </h3>

              <div className="booking-details">
                <p>
                  <strong>Seats:</strong> {booking.seats}
                </p>

                <p>
                  <strong>Venue:</strong>{" "}
                  {booking.event?.venue || "Not specified"}
                </p>

                <p>
                  <strong>Date:</strong>{" "}
                  {booking.event?.eventDate
                    ? new Date(
                        booking.event.eventDate
                      ).toLocaleString()
                    : "Not specified"}
                </p>

                <p>
                  <strong>Booking ID:</strong>{" "}
                  {booking.id}
                </p>
              </div>

              {booking.status === "CONFIRMED" && (
                <button
                  className="cancel-booking-button"
                  onClick={() => handleCancelClick(booking.id)}
                  disabled={cancellingId === booking.id}
                >
                  {cancellingId === booking.id
                    ? "Cancelling..."
                    : "Cancel Booking"}
                </button>
              )}

              {booking.status === "CANCELLED" && (
                <p className="cancelled-note">
                  This booking has been cancelled.
                </p>
              )}

            </article>
          ))}
        </div>

      </main>

      {showCancelModal && (
        <div className="booking-modal-overlay">
          <div
            className="booking-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
          >
            <div className="booking-modal-icon">
              🎟️
            </div>

            <h2 id="booking-modal-title">
              Cancel Your Booking?
            </h2>

            <p>
              Are you sure you want to cancel this event booking?
            </p>

            {selectedBooking && (
              <div className="booking-modal-details">
                <strong>
                  {selectedBooking.event?.name || "Your Event"}
                </strong>

                <span>
                  {selectedBooking.seats} seat(s) booked
                </span>
              </div>
            )}

            <p className="booking-modal-warning">
              Your booked seats will be released and made available again.
            </p>

            <div className="booking-modal-actions">
              <button
                className="keep-booking-button"
                onClick={handleCloseModal}
                disabled={cancellingId !== null}
              >
                Keep Booking
              </button>

              <button
                className="confirm-booking-cancel-button"
                onClick={handleConfirmCancel}
                disabled={cancellingId !== null}
              >
                {cancellingId !== null
                  ? "Cancelling..."
                  : "Yes, Cancel Booking"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default MyBookings;
