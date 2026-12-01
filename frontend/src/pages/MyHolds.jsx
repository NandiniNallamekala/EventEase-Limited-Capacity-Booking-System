
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getMyHolds,
  cancelSeatHold,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./MyHolds.css";

function MyHolds() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [holds, setHolds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState(null);
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Custom confirmation popup states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedHoldId, setSelectedHoldId] = useState(null);

  const fetchHolds = async () => {
    try {
      const data = await getMyHolds();
      setHolds(data.holds || []);
      setError("");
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

    fetchHolds();
  }, [isAuthenticated, navigate]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getRemainingTime = (expiresAt) => {
    const remaining = Math.max(
      0,
      Math.ceil(
        (new Date(expiresAt).getTime() - currentTime) / 1000
      )
    );

    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // Open custom popup
  const handleCancelClick = (holdId) => {
    setSelectedHoldId(holdId);
    setShowCancelModal(true);
  };

  // Close custom popup
  const handleCloseModal = () => {
    if (cancellingId) return;

    setShowCancelModal(false);
    setSelectedHoldId(null);
  };

  // Confirm cancellation
  const handleConfirmCancelHold = async () => {
    if (!selectedHoldId || cancellingId) return;

    const holdId = selectedHoldId;

    try {
      setCancellingId(holdId);
      setError("");
      setMessage("");

      const data = await cancelSeatHold(holdId);

      setHolds((previousHolds) =>
        previousHolds.map((hold) =>
          hold.id === holdId
            ? { ...hold, status: "CANCELLED" }
            : hold
        )
      );

      setMessage(
        data.message || "Seat hold cancelled successfully!"
      );
    } catch (err) {
      setError(err.message);
      await fetchHolds();
    } finally {
      setCancellingId(null);
      setShowCancelModal(false);
      setSelectedHoldId(null);
    }
  };

  if (!isAuthenticated) {
    return <p>Please login to view your seat holds.</p>;
  }

  const selectedHold = holds.find(
    (hold) => hold.id === selectedHoldId
  );

  return (
    <div className="my-holds-page">

      {/* NAVBAR */}
      <nav className="holds-navbar">
        <h2>
          EventEase<span>.</span>
        </h2>

        <button onClick={() => navigate("/events")}>
          ← Explore Events
        </button>
      </nav>

      {/* HERO SECTION */}
      <section className="holds-hero">
        <p>YOUR TEMPORARY RESERVATIONS</p>
        <h1>My Seat Holds ⏳</h1>
        <span>
          Track your reserved seats and countdown timers.
        </span>
      </section>

      {/* MAIN CONTENT */}
      <main className="holds-main">

        <h2>Your Seat Reservations</h2>

        <div className="hold-instruction">
          <h3>⏰ Important Information</h3>
          <p>
            Seats are temporarily reserved for 2 minutes.
            Confirm your booking before the timer expires.
          </p>
        </div>

        {message && (
          <div className="hold-success">
            ✅ {message}
          </div>
        )}

        {loading && (
          <p>Loading your seat holds...</p>
        )}

        {error && (
          <p className="hold-error">{error}</p>
        )}

        {!loading && !error && holds.length === 0 && (
          <div className="empty-holds">
            <h3>No Seat Holds Yet!</h3>
            <p>
              You haven't temporarily reserved any seats.
            </p>

            <button onClick={() => navigate("/events")}>
              Explore Events →
            </button>
          </div>
        )}

        {/* HOLD CARDS */}
        <div className="holds-grid">
          {holds.map((hold) => {
            const expired =
              new Date(hold.expiresAt).getTime() <= currentTime;

            const active =
              hold.status === "ACTIVE" && !expired;

            const displayedStatus =
              expired && hold.status === "ACTIVE"
                ? "EXPIRED"
                : hold.status;

            return (
              <article className="hold-card" key={hold.id}>

                <div className="hold-card-top">
                  <span>🎟️ Seat Reservation</span>

                  <span
                    className={`hold-status ${
                      active
                        ? "active"
                        : displayedStatus.toLowerCase()
                    }`}
                  >
                    {displayedStatus}
                  </span>
                </div>

                <h3>
                  {hold.event?.name || "Event"}
                </h3>

                <div className="hold-details">
                  <p>
                    <strong>Seats Reserved:</strong>{" "}
                    {hold.seats}
                  </p>

                  <p>
                    <strong>Venue:</strong>{" "}
                    {hold.event?.venue || "Not specified"}
                  </p>

                  <p>
                    <strong>Hold ID:</strong>{" "}
                    {hold.id}
                  </p>

                  <p>
                    <strong>Expires At:</strong>{" "}
                    {new Date(hold.expiresAt).toLocaleString()}
                  </p>
                </div>

                {active ? (
                  <>
                    <div className="hold-countdown">
                      <span>Time Remaining</span>

                      <strong>
                        {getRemainingTime(hold.expiresAt)}
                      </strong>

                      <p>
                        Confirm your booking before time runs out!
                      </p>
                    </div>

                    <button
                      className="cancel-hold-button"
                      onClick={() => handleCancelClick(hold.id)}
                      disabled={cancellingId === hold.id}
                    >
                      ✖ Cancel Hold
                    </button>
                  </>
                ) : (
                  <p className="hold-finished">
                    {displayedStatus === "CONVERTED"
                      ? "This hold was converted into a booking."
                      : displayedStatus === "CANCELLED"
                      ? "This hold was cancelled."
                      : "This temporary reservation has expired."}
                  </p>
                )}

              </article>
            );
          })}
        </div>
      </main>

      {/* CUSTOM CANCEL CONFIRMATION POPUP */}
      {showCancelModal && (
        <div className="cancel-modal-overlay">
          <div
            className="cancel-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-modal-title"
          >
            <div className="cancel-modal-icon">
              🪑
            </div>

            <h2 id="cancel-modal-title">
              Cancel Seat Hold?
            </h2>

            <p>
              Are you sure you want to cancel your temporary
              seat reservation?
            </p>

            {selectedHold && (
              <div className="cancel-modal-details">
                <strong>
                  {selectedHold.event?.name || "Your Event"}
                </strong>
                <span>
                  {selectedHold.seats} seat(s) reserved
                </span>
              </div>
            )}

            <p className="cancel-modal-warning">
              Your reserved seats will be released.
            </p>

            <div className="cancel-modal-actions">
              <button
                className="keep-hold-button"
                onClick={handleCloseModal}
                disabled={cancellingId !== null}
              >
                Keep Seats
              </button>

              <button
                className="confirm-cancel-button"
                onClick={handleConfirmCancelHold}
                disabled={cancellingId !== null}
              >
                {cancellingId !== null
                  ? "Cancelling..."
                  : "Yes, Cancel Hold"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default MyHolds;
