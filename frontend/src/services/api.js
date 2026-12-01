
const API_URL = import.meta.env.VITE_API_URL;

// ============================================
// COMMON API REQUEST FUNCTION
// ============================================

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
      ...options.headers,
    },
  });

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch (error) {
      throw new Error(
        "Backend returned an invalid response. Please check the backend terminal."
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}`
    );
  }

  if (!responseText) {
    throw new Error(
      `Backend returned an empty response. Status: ${response.status}`
    );
  }

  return data;
};


// ============================================
// AUTHENTICATION APIs
// ============================================

export const signupUser = (userData) =>
  apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(userData),
  });

export const loginUser = (userData) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(userData),
  });

// CHANGE PASSWORD
export const changePassword = (passwordData) =>
  apiRequest("/auth/change-password", {
    method: "PATCH",
    body: JSON.stringify(passwordData),
  });


// ============================================
// EVENT APIs
// ============================================

export const getEvents = () =>
  apiRequest("/events");

export const createEvent = (eventData) =>
  apiRequest("/events", {
    method: "POST",
    body: JSON.stringify(eventData),
  });


// ============================================
// SEAT HOLD APIs
// ============================================

export const createHold = (eventId, seats) =>
  apiRequest(`/holds/${eventId}`, {
    method: "POST",
    body: JSON.stringify({ seats }),
  });

export const getMyHolds = () =>
  apiRequest("/holds/my");

export const cancelSeatHold = (holdId) =>
  apiRequest(`/holds/${holdId}/cancel`, {
    method: "DELETE",
  });


// ============================================
// BOOKING APIs
// ============================================

export const confirmBooking = (holdId, idempotencyKey) =>
  apiRequest(`/bookings/${holdId}/confirm`, {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
  });

export const getMyBookings = () =>
  apiRequest("/bookings/my");

export const cancelBooking = (bookingId) =>
  apiRequest(`/bookings/${bookingId}/cancel`, {
    method: "PATCH",
  });

