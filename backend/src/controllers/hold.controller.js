
import prisma from "../db.js";

// ============================================
// 1. CREATE SEAT HOLD
// ============================================

export const createSeatHold = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { seats } = req.body ?? {};

    if (!Number.isSafeInteger(seats) || seats < 1) {
      return res.status(400).json({
        success: false,
        message: "Seats must be a positive whole number",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Lock event row to prevent overselling
      const lockedEvents = await tx.$queryRaw`
        SELECT id FROM "Event"
        WHERE id = ${eventId}
        FOR UPDATE
      `;

      if (lockedEvents.length === 0) {
        return { status: "NOT_FOUND" };
      }

      const event = await tx.event.findUnique({
        where: { id: eventId },
      });

      // Find expired active holds
      const expiredHolds = await tx.seatHold.findMany({
        where: {
          eventId,
          status: "ACTIVE",
          expiresAt: { lte: new Date() },
        },
        select: {
          id: true,
          seats: true,
        },
      });

      const expiredSeats = expiredHolds.reduce(
        (total, hold) => total + hold.seats,
        0
      );

      // Release expired seats
      if (expiredHolds.length > 0) {
        await tx.seatHold.updateMany({
          where: {
            id: {
              in: expiredHolds.map((hold) => hold.id),
            },
            status: "ACTIVE",
          },
          data: {
            status: "EXPIRED",
          },
        });

        await tx.event.update({
          where: { id: eventId },
          data: {
            heldSeats: { decrement: expiredSeats },
          },
        });
      }

      // Calculate available seats
      const availableSeats =
        event.capacity -
        event.bookedSeats -
        (event.heldSeats - expiredSeats);

      if (seats > availableSeats) {
        return {
          status: "INSUFFICIENT_SEATS",
          availableSeats,
        };
      }

      // Create a hold for 2 minutes
      const expiresAt = new Date(Date.now() + 2 * 60 * 1000);

      const hold = await tx.seatHold.create({
        data: {
          seats,
          expiresAt,
          userId: req.user.id,
          eventId,
        },
      });

      // Update held seat counter
      await tx.event.update({
        where: { id: eventId },
        data: {
          heldSeats: { increment: seats },
        },
      });

      return {
        status: "SUCCESS",
        hold,
        availableSeats: availableSeats - seats,
      };
    });

    if (result.status === "NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (result.status === "INSUFFICIENT_SEATS") {
      return res.status(409).json({
        success: false,
        message: "Not enough seats available",
        availableSeats: result.availableSeats,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Seats held successfully for 2 minutes",
      hold: result.hold,
      availableSeats: result.availableSeats,
    });
  } catch (error) {
    console.error("Create seat hold error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while holding seats",
    });
  }
};


// ============================================
// 2. GET MY SEAT HOLDS
// ============================================

export const getMyHolds = async (req, res) => {
  try {
    const holds = await prisma.seatHold.findMany({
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
      totalHolds: holds.length,
      holds,
    });
  } catch (error) {
    console.error("Get my holds error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching your seat holds",
    });
  }
};


// ============================================
// 3. CANCEL MY ACTIVE SEAT HOLD
// ============================================

export const cancelSeatHold = async (req, res) => {
  try {
    const { holdId } = req.params;

    const result = await prisma.$transaction(async (tx) => {
      // Find the hold
      const existingHold = await tx.seatHold.findUnique({
        where: { id: holdId },
      });

      if (!existingHold) {
        return { status: "NOT_FOUND" };
      }

      // Check ownership
      if (existingHold.userId !== req.user.id) {
        return { status: "FORBIDDEN" };
      }

      // Lock event row
      await tx.$queryRaw`
        SELECT id FROM "Event"
        WHERE id = ${existingHold.eventId}
        FOR UPDATE
      `;

      // Lock hold row
      await tx.$queryRaw`
        SELECT id FROM "SeatHold"
        WHERE id = ${holdId}
        FOR UPDATE
      `;

      // Recheck hold after locking
      const hold = await tx.seatHold.findUnique({
        where: { id: holdId },
      });

      if (hold.status !== "ACTIVE") {
        return { status: "NOT_ACTIVE" };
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

      // Cancel hold
      await tx.seatHold.update({
        where: { id: holdId },
        data: { status: "CANCELLED" },
      });

      // Release reserved seats
      await tx.event.update({
        where: { id: hold.eventId },
        data: {
          heldSeats: { decrement: hold.seats },
        },
      });

      return {
        status: "SUCCESS",
        seatsReleased: hold.seats,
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
        message: "You cannot cancel another user's seat hold",
      });
    }

    if (result.status === "NOT_ACTIVE") {
      return res.status(409).json({
        success: false,
        message: "This seat hold is no longer active",
      });
    }

    if (result.status === "EXPIRED") {
      return res.status(409).json({
        success: false,
        message: "This seat hold has already expired",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Seat hold cancelled successfully",
      seatsReleased: result.seatsReleased,
    });
  } catch (error) {
    console.error("Cancel seat hold error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while cancelling the seat hold",
    });
  }
};
