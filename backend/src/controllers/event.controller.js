
import prisma from "../db.js";

// Create a new event
export const createEvent = async (req, res) => {
  try {
    const {
      name,
      description,
      venue,
      eventDate,
      capacity,
    } = req.body ?? {};

    if (typeof name !== "string" || name.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Event name is required",
      });
    }

    if (name.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Event name must not exceed 150 characters",
      });
    }

    const eventCapacity = Number(capacity);

    if (!Number.isSafeInteger(eventCapacity) || eventCapacity < 1) {
      return res.status(400).json({
        success: false,
        message: "Capacity must be a positive whole number",
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be text",
      });
    }

    if (
      venue !== undefined &&
      venue !== null &&
      typeof venue !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Venue must be text",
      });
    }

    let parsedEventDate = null;

    if (eventDate !== undefined && eventDate !== null && eventDate !== "") {
      if (typeof eventDate !== "string") {
        return res.status(400).json({
          success: false,
          message: "Event date must be a valid date string",
        });
      }

      parsedEventDate = new Date(eventDate);

      if (Number.isNaN(parsedEventDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid event date",
        });
      }
    }

    const event = await prisma.event.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        venue: venue?.trim() || null,
        eventDate: parsedEventDate,
        capacity: eventCapacity,
        organiserId: req.user.id,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event,
    });

  } catch (error) {
    console.error("Create event error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating the event",
    });
  }
};


// Release expired holds before displaying events
const releaseExpiredHolds = async () => {
  const now = new Date();

  await prisma.$transaction(async (tx) => {

    // Get event IDs in a consistent order
    const events = await tx.event.findMany({
      select: {
        id: true,
      },
      orderBy: {
        id: "asc",
      },
    });

    for (const event of events) {

      // Lock the event row
      await tx.$queryRaw`
        SELECT id
        FROM "Event"
        WHERE id = ${event.id}
        FOR UPDATE
      `;

      // Find expired active holds
      const expiredHolds = await tx.seatHold.findMany({
        where: {
          eventId: event.id,
          status: "ACTIVE",
          expiresAt: {
            lte: now,
          },
        },
        select: {
          id: true,
          seats: true,
        },
      });

      if (expiredHolds.length === 0) {
        continue;
      }

      const expiredSeats = expiredHolds.reduce(
        (total, hold) => total + hold.seats,
        0
      );

      // Mark expired holds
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

      // Release their seats
      await tx.event.update({
        where: {
          id: event.id,
        },
        data: {
          heldSeats: {
            decrement: expiredSeats,
          },
        },
      });
    }
  });
};


// Get all events
export const getAllEvents = async (req, res) => {
  try {

    // Release expired holds before reading availability
    await releaseExpiredHolds();

    const events = await prisma.event.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        description: true,
        venue: true,
        eventDate: true,
        capacity: true,
        heldSeats: true,
        bookedSeats: true,
        createdAt: true,
      },
    });

    const formattedEvents = events.map((event) => ({
      ...event,
      availableSeats:
        event.capacity - event.heldSeats - event.bookedSeats,
    }));

    return res.status(200).json({
      success: true,
      totalEvents: formattedEvents.length,
      events: formattedEvents,
    });

  } catch (error) {
    console.error("Get events error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while fetching events",
    });
  }
};
