
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { changePassword } from "../services/api";
import { useAuth } from "../context/AuthContext";
import "./ChangePassword.css";

function ChangePassword() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      await changePassword({
        newPassword,
        confirmPassword,
      });

      setSuccess("Password changed successfully!");

      // Clear the current browser session.
      logout();

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);

    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="change-password-container">
      <div className="change-password-card">

        <h1>🔐 Change Password</h1>

        <p className="change-password-subtitle">
          Create a new password for your EventEase account.
        </p>

        <form onSubmit={handleSubmit}>

          <label>New Password</label>
          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          <label>Confirm New Password</label>
          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          {error && (
            <p className="password-error">{error}</p>
          )}

          {success && (
            <p className="password-success">{success}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Changing Password..." : "Change Password"}
          </button>

        </form>

        <button
          className="back-button"
          onClick={() => navigate(-1)}
          type="button"
        >
          ← Go Back
        </button>

      </div>
    </div>
  );
}

export default ChangePassword;
