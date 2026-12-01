
-- Prevent negative event capacity
ALTER TABLE "Event"
ADD CONSTRAINT "Event_capacity_nonnegative_check"
CHECK ("capacity" >= 0);

-- Prevent negative held seats
ALTER TABLE "Event"
ADD CONSTRAINT "Event_heldSeats_nonnegative_check"
CHECK ("heldSeats" >= 0);

-- Prevent negative booked seats
ALTER TABLE "Event"
ADD CONSTRAINT "Event_bookedSeats_nonnegative_check"
CHECK ("bookedSeats" >= 0);

-- Prevent overselling at database level
ALTER TABLE "Event"
ADD CONSTRAINT "Event_no_overselling_check"
CHECK ("heldSeats" + "bookedSeats" <= "capacity");
