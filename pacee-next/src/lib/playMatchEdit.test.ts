import { describe, expect, it } from "vitest";
import { canEditPlayMatch, toPlayMatchEditForm, validatePlayMatchEdit } from "./playMatchEdit";

const sample = {
  title: "Evening game",
  sport: "Badminton",
  matchType: "casual",
  matchDate: "2026-11-15",
  startTime: "18:30:00",
  endTime: "19:30:00",
  timeFlexible: false,
  skillLevel: "intermediate",
  visibility: "public",
  locationText: "Court 2",
  city: "Pune",
  depositAmount: 20,
  maxPlayers: 8,
};

describe("Play match editing helpers", () => {
  it("prepopulates fields using the API's local date and time formats", () => {
    expect(toPlayMatchEditForm(sample)).toMatchObject({
      matchDate: "2026-11-15",
      startTime: "18:30",
      endTime: "19:30",
      depositAmount: "20",
      maxPlayers: "8",
    });
  });

  it("only permits open or full matches that have not started in Asia/Kolkata", () => {
    const now = new Date("2026-11-15T12:00:00+05:30");
    expect(canEditPlayMatch({ status: "open", matchDate: "2026-11-15", startTime: "18:30", timeFlexible: false }, now)).toBe(true);
    expect(canEditPlayMatch({ status: "full", matchDate: "2026-11-15", startTime: "11:00", timeFlexible: false }, now)).toBe(false);
    expect(canEditPlayMatch({ status: "cancelled", matchDate: "2026-11-16", startTime: "18:30", timeFlexible: false }, now)).toBe(false);
    expect(canEditPlayMatch({ status: "open", matchDate: "2026-11-15", startTime: "18:30", timeFlexible: true }, now)).toBe(false);
  });

    it("validates capacity against the current confirmed roster and rejects malformed amounts", () => {
    const form = toPlayMatchEditForm(sample);
    const testNow = new Date("2026-11-01T12:00:00+05:30");

    expect(validatePlayMatchEdit(
      { ...form, maxPlayers: "3" },
      4,
      ["Badminton"],
      testNow,
    )).toMatch(/confirmed players/);

    expect(validatePlayMatchEdit(
      { ...form, depositAmount: "20.999" },
      4,
      ["Badminton"],
      testNow,
    )).toMatch(/Deposit/);

    expect(validatePlayMatchEdit(form, 4, ["Badminton"], testNow)).toBe("");

    expect(validatePlayMatchEdit(
      { ...form, endTime: "18:00" },
      4,
      ["Badminton"],
      testNow,
    )).toMatch(/End time/);

    expect(validatePlayMatchEdit(
      { ...form, matchDate: "2026-02-31" },
      4,
      ["Badminton"],
      testNow,
    )).toMatch(/valid match date/);
  });
});
