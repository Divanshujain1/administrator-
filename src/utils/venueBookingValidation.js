export const isRealBookingDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

// Keep booking writes aligned with the hourly slots exposed by getSlotsForVenue.
export const isOneHourSlotWithinVenueHours = (startTime, endTime, openTime, closeTime) => {
  if (!/^([01]\d|2[0-3]):00$/.test(startTime)) return false;
  const [startHour] = startTime.split(":").map(Number);
  const [openHour, openMinute] = String(openTime).slice(0, 5).split(":").map(Number);
  const [closeHour] = String(closeTime).slice(0, 5).split(":").map(Number);
  const firstSlotHour = openMinute > 0 ? openHour + 1 : openHour;
  const lastSlotHour = closeHour - 1;
  return (
    endTime === `${String(startHour + 1).padStart(2, "0")}:00` &&
    startHour >= firstSlotHour &&
    startHour <= lastSlotHour
  );
};
