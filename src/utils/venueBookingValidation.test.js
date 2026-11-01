import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isOneHourSlotWithinVenueHours,
  isRealBookingDate,
} from "./venueBookingValidation.js";

test("booking date validation rejects impossible calendar dates", () => {
  assert.equal(isRealBookingDate("2026-02-28"), true);
  assert.equal(isRealBookingDate("2026-02-29"), false);
  assert.equal(isRealBookingDate("2026-13-01"), false);
  assert.equal(isRealBookingDate("26-02-28"), false);
});

test("booking slot validation accepts hourly slots returned by venue availability", () => {
  for (let hour = 6; hour <= 21; hour += 1) {
    const start = `${String(hour).padStart(2, "0")}:00`;
    const end = `${String(hour + 1).padStart(2, "0")}:00`;
    assert.equal(isOneHourSlotWithinVenueHours(start, end, "06:00", "22:00"), true);
  }
});

test("booking slot validation rejects arbitrary, partial, and out-of-hours intervals", () => {
  assert.equal(isOneHourSlotWithinVenueHours("06:30", "07:30", "06:00", "22:00"), false);
  assert.equal(isOneHourSlotWithinVenueHours("06:00", "08:00", "06:00", "22:00"), false);
  assert.equal(isOneHourSlotWithinVenueHours("05:00", "06:00", "06:00", "22:00"), false);
  assert.equal(isOneHourSlotWithinVenueHours("22:00", "23:00", "06:00", "22:00"), false);
});

test("booking slots match availability when opening time is not on the hour", () => {
  assert.equal(isOneHourSlotWithinVenueHours("06:00", "07:00", "06:30", "22:00"), false);
  assert.equal(isOneHourSlotWithinVenueHours("07:00", "08:00", "06:30", "22:00"), true);
});
