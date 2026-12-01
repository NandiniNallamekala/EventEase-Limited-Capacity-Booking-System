
import express from "express";
import cors from "cors";
import helmet from "helmet";
import "dotenv/config";

// Database connection
import prisma from "./db.js";

// Route imports
import authRoutes from "./routes/auth.routes.js";
import eventRoutes from "./routes/event.routes.js";
import holdRoutes from "./routes/hold.routes.js";
import bookingRoutes from "./routes/booking.routes.js";

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.send("Welcome to EventEase Backend!");
});

// Database health check
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "EventEase backend and database are connected!",
      database: "Connected",
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Event management routes
app.use("/api/events", eventRoutes);

// Seat hold routes
app.use("/api/holds", holdRoutes);

// Booking confirmation routes
app.use("/api/bookings", bookingRoutes);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("       EVENTEASE BACKEND");
  console.log("----------------------------------");
  console.log(`Server running at http://localhost:${PORT}`);
  console.log("----------------------------------");
});
