
import prisma from "../db.js";

// ============================================
// 1. CONFIRM BOOKING
// ============================================

export const confirmBooking = async (req, res) => {
  try {
    const { holdId } = req.params;
    const idempotencyKey = req.get("Idempotency-Key")?.trim();

    if (!holdId || typeof holdId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid hold ID is required",
      });
    }

    if (
      !idempotencyKey ||
      idempotencyKey.length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid Idempotency-Key header is required",
      });
    }

    const existingHold = await prisma.seatHold.findUnique({
      where: { id: holdId },
      select: { id: true, eventId: true },
    });

    if (!existingHold) {
      return res.status(404).json({
        success: false,
        message: "Seat hold not found",
      });
    }

    const result = await prisma.$transaction(async (tx) => {

      // Lock event row
      await tx.$queryRaw`
        SELECT id FROM "Event"
        WHERE id = ${existingHold.eventId}
        FOR UPDATE
      `;

      // Check previous booking with the same key
      const previousBooking = await tx.booking.findUnique({
        where: {
          userId_idempotencyKey: {
            userId: req.user.id,
            idempotencyKey,
          },
        },
      });

      if (previousBooking) {
        // Do not allow the same key for a different hold
        if (previousBooking.holdId !== holdId) {
          return { status: "KEY_REUSED" };
        }

        return {
          status: "ALREADY_BOOKED",
          booking: previousBooking,
        };
      }

      // Lock requested hold
      await tx.$queryRaw`
        SELECT id FROM "SeatHold"
        WHERE id = ${holdId}
        FOR UPDATE
      `;

      const hold = await tx.seatHold.findUnique({
        where: { id: holdId },
      });

      if (!hold) return { status: "NOT_FOUND" };

      if (hold.userId !== req.user.id) {
        return { status: "FORBIDDEN" };
      }

      if (hold.status !== "ACTIVE") {
        return { status: "INVALID_HOLD" };
      }

      // Check expiry
      if (hold.expiresAt <= new Date()) {
        await tx.seatHold.update({
          where: { id: holdId },
          data: { status: "EXPIRED" },
        });

        await tx.event.update({
          where: { id: hold.eventId },
          data: {
            heldSeats: { decrement: hold.seats },
          },
        });

        return { status: "EXPIRED" };
      }

      // Create booking
      const booking = await tx.booking.create({
        data: {
          seats: hold.seats,
          idempotencyKey,
          userId: req.user.id,
          eventId: hold.eventId,
          holdId: hold.id,
        },
      });

      // Convert hold
      await tx.seatHold.update({
        where: { id: holdId },
        data: { status: "CONVERTED" },
      });

      // Update event counters
      await tx.event.update({
        where: { id: hold.eventId },
        data: {
          heldSeats: { decrement: hold.seats },
          bookedSeats: { increment: hold.seats },
        },
      });

      return {
        status: "SUCCESS",
        booking,
      };
    });

    if (result.status === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Seat hold not found",
      });
    }

    if (result.status === "FORBIDDEN") {
      return res.status(403).json({
        success: false,
        message: "You cannot confirm someone else's hold",
      });
    }

    if (result.status === "EXPIRED") {
      return res.status(410).json({
        success: false,
        message: "Seat hold has expired",
      });
    }

    if (result.status === "INVALID_HOLD") {
      return res.status(409).json({
        success: false,
        message: "This seat hold is no longer active",
      });
    }

    if (result.status === "KEY_REUSED") {
      return res.status(409).json({
        success: false,
        message: "This Idempotency-Key has already been used for a different hold",
      });
    }

    if (result.status === "ALREADY_BOOKED") {
      return res.status(200).json({
        success: true,
        message: "Booking already exists. Returning the same booking.",
        booking: result.booking,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Booking confirmed successfully",
      booking: result.booking,
    });

  } catch (error) {

    // Handle duplicate idempotency requests
    if (error.code === "P2002") {
      try {
        const previousBooking = await prisma.booking.findUnique({
          where: {
            userId_idempotencyKey: {
              userId: req.user.id,
              idempotencyKey: req.get("Idempotency-Key")?.trim(),
            },
          },
        });

        if (previousBooking) {
          if (previousBooking.holdId !== req.params.holdId) {
            return res.status(409).json({
              success: false,
              message: "This Idempotency-Key has already been used for a different hold",
            });
          }

          return res.status(200).json({
            success: true,
            message: "Booking already exists. Returning the same booking.",
            booking: previousBooking,
          });
        }
      } catch (lookupError) {
        console.error("Duplicate booking lookup error:", lookupError);
      }
    }

    console.error("Confirm booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while confirming the booking",
    });
  }
};


// ============================================
// 2. CANCEL BOOKING
// ============================================

export const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId || typeof bookingId !== "string") {
      return res.status(400).json({
        success: false,
        message: "Valid booking ID is required",
      });
    }

    const existingBooking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        eventId: true,
      },
    });

    if (!existingBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    const result = await prisma.$transaction(async (tx) => {

      // Lock event row first
      await tx.$queryRaw`
        SELECT id FROM "Event"
        WHERE id = ${existingBooking.eventId}
        FOR UPDATE
      `;

      // Lock booking row
      await tx.$queryRaw`
        SELECT id FROM "Booking"
        WHERE id = ${bookingId}
        FOR UPDATE
      `;

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
      });

      if (!booking) return { status: "NOT_FOUND" };

      if (booking.userId !== req.user.id) {
        return { status: "FORBIDDEN" };
      }

      if (booking.status === "CANCELLED") {
        return { status: "ALREADY_CANCELLED" };
      }

      const cancelledBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { status: "CANCELLED" },
      });

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          bookedSeats: {
            decrement: booking.seats,
          },
        },
      });

      return {
        status: "SUCCESS",
        booking: cancelledBooking,
      };
    });

    if (result.status === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (result.status === "FORBIDDEN") {
      return res.status(403).json({
        success: false,
        message: "You cannot cancel someone else's booking",
      });
    }

    if (result.status === "ALREADY_CANCELLED") {
      return res.status(409).json({
        success: false,
        message: "This booking has already been cancelled",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully. Seats released.",
      booking: result.booking,
    });

  } catch (error) {
    console.error("Cancel booking error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while cancelling the booking",
    });
  }
};


// ============================================
// 3. GET MY BOOKINGS
// ============================================

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        userId: req.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        event: {
          select: {
            id: true,
            name: true,
            description: true,
            venue: true,
            eventDate: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      totalBookings: bookings.length,
      bookings,
    });

  } catch (error) {
    console.error("Get my bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching your bookings",
    });
  }
};
