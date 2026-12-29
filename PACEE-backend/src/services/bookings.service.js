
import { sql } from "../config/db.js";
import { isOneHourSlotWithinVenueHours, isRealBookingDate } from "../utils/venueBookingValidation.js";

// A booking that's still payment_status='pending' this long after creation is
// treated as abandoned. Keep this value consistent with venues.service.js.
export const STALE_PENDING_GRACE_MINUTES = 30;

export const createBooking = async ({
  userId,
  venueId,
  sportId,
  bookingDate,
  startTime,
  endTime,
}) => {
  if (!isRealBookingDate(bookingDate)) {
    throw new Error("INVALID_BOOKING_DATE");
  }
  if (startTime >= endTime) {
    throw new Error("End time must be after start time");
  }

  const venueRows = await sql`
    SELECT open_time, close_time,
      ${bookingDate}::date >= (NOW() AT TIME ZONE 'Asia/Kolkata')::date AS is_bookable_date
    FROM venues
    WHERE id = ${venueId} AND deleted_at IS NULL
    LIMIT 1
  `;
  const venue = venueRows[0];
  if (!venue || !venue.is_bookable_date) {
    throw new Error("VENUE_UNAVAILABLE_FOR_BOOKING");
  }
  if (!isOneHourSlotWithinVenueHours(startTime, endTime, venue.open_time, venue.close_time)) {
    throw new Error("INVALID_BOOKING_SLOT");
  }

  const sportCheck = await sql`
    SELECT 1
    FROM venue_sports
    WHERE venue_id = ${venueId}
      AND sport_id = ${sportId}
    LIMIT 1
  `;

  if (sportCheck.length === 0) {
    throw new Error("SPORT_NOT_AVAILABLE");
  }

  const priceRows = await sql`
    SELECT price
    FROM venue_pricing
    WHERE venue_id = ${venueId}
      AND ${startTime}::time >= start_time
      AND ${startTime}::time < end_time
    ORDER BY start_time ASC
    LIMIT 1
  `;

  const price = priceRows[0]?.price;

  if (price == null) {
    throw new Error(
      "No pricing available for this venue at the selected time"
    );
  }

  // Release abandoned, unpaid booking holds after the grace period.
  await sql`
    UPDATE bookings
    SET status = 'cancelled',
        updated_at = NOW()
    WHERE venue_id = ${venueId}
      AND sport_id = ${sportId}
      AND booking_date = ${bookingDate}
      AND start_time = ${startTime}::time
      AND status != 'cancelled'
      AND payment_status = 'pending'
      AND created_at <
        NOW() - (${STALE_PENDING_GRACE_MINUTES} * INTERVAL '1 minute')
  `;

  const rows = await sql`
    INSERT INTO bookings (
      user_id,
      venue_id,
      sport_id,
      booking_date,
      start_time,
      end_time,
      price
    )
    VALUES (
      ${userId},
      ${venueId},
      ${sportId},
      ${bookingDate},
      ${startTime}::time,
      ${endTime}::time,
      ${price}
    )
    RETURNING id
  `;

  return {
    id: rows[0].id,
    status: "Booking Confirmed Successfully",
  };
};

// Shared by getMyBookings and getBookingById so response shapes stay consistent.
const mapBookingRow = (r) => ({
  id: r.id,
  bookingDate: r.booking_date,
  startTime: r.start_time,
  endTime: r.end_time,
  price: Number(r.price),
  status: r.status,
  paymentStatus: r.payment_status,
  createdAt: r.created_at,
  venueName: r.venue_name,
  venueAddress: r.venue_address,
  sportName: r.sport_name,
});

export const getMyBookings = async (userId) => {
  const rows = await sql`
    SELECT
      b.id,
      b.booking_date,
      b.start_time,
      b.end_time,
      b.price,
      b.status,
      b.payment_status,
      b.created_at,
      v.name AS venue_name,
      v.address AS venue_address,
      s.name AS sport_name
    FROM bookings b
    JOIN venues v ON v.id = b.venue_id
    JOIN sports s ON s.id = b.sport_id
    WHERE b.user_id = ${userId}
    ORDER BY b.booking_date DESC, b.start_time DESC
  `;

  return rows.map(mapBookingRow);
};

/**
 * Retrieve a single booking belonging to this user.
 * A missing booking and another user's booking both return null.
 */
export const getBookingById = async (bookingId, userId) => {
  const rows = await sql`
    SELECT
      b.id,
      b.booking_date,
      b.start_time,
      b.end_time,
      b.price,
      b.status,
      b.payment_status,
      b.created_at,
      v.name AS venue_name,
      v.address AS venue_address,
      s.name AS sport_name
    FROM bookings b
    JOIN venues v ON v.id = b.venue_id
    JOIN sports s ON s.id = b.sport_id
    WHERE b.id = ${bookingId}
      AND b.user_id = ${userId}
    LIMIT 1
  `;

  return rows[0] ? mapBookingRow(rows[0]) : null;
};

/**
 * Cancel a booking owned by the user.
 *
 * Returns:
 * - { id, status } when cancellation succeeds
 * - { id, status, alreadyCancelled: true } if it was already cancelled
 * - null if it does not exist or does not belong to the user
 *
 * The conditional UPDATE makes duplicate cancellation requests safe
 * against concurrent requests.
 */
export const cancelBooking = async (bookingId, userId) => {
  const rows = await sql`
    UPDATE bookings
    SET status = 'cancelled',
        updated_at = NOW()
    WHERE id = ${bookingId}
      AND user_id = ${userId}
      AND LOWER(COALESCE(status::text, '')) <> 'cancelled'
    RETURNING id, status
  `;

  if (rows[0]) {
    return {
      id: rows[0].id,
      status: rows[0].status,
    };
  }

  // The update may have matched nothing because the booking is missing,
  // belongs to another user, or has already been cancelled.
  const existing = await sql`
    SELECT id, status
    FROM bookings
    WHERE id = ${bookingId}
      AND user_id = ${userId}
    LIMIT 1
  `;

  if (!existing[0]) {
    return null;
  }

  if (
    String(existing[0].status ?? "").toLowerCase() === "cancelled"
  ) {
    return {
      id: existing[0].id,
      status: existing[0].status,
      alreadyCancelled: true,
    };
  }

  // The update failed for an unexpected reason. Don't report false success.
  throw new Error("BOOKING_CANCELLATION_FAILED");
};
