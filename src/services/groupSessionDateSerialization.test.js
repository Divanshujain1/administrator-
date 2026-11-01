import { after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import pg from "pg";
import { serializeSessionDate } from "./groupSessions.service.js";

const originalTimezone = process.env.TZ;
process.env.TZ = "Asia/Calcutta";
after(() => {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
});

const parsePostgresDate = pg.types.getTypeParser(1082, "text");
const serviceSource = readFileSync(new URL("./groupSessions.service.js", import.meta.url), "utf8");
const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

test("PostgreSQL DATE values retain their calendar date across every weekday and a month boundary", () => {
  const byWeekday = Array.from({ length: 7 }, () => []);
  const first = new Date("2026-11-09T00:00:00.000Z");
  const last = new Date("2026-11-29T00:00:00.000Z");

  for (let cursor = first; cursor <= last; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    const expectedDate = cursor.toISOString().slice(0, 10);
    const expectedWeekday = cursor.getUTCDay();
    const pgDate = parsePostgresDate(expectedDate);
    const apiDate = serializeSessionDate(pgDate);
    const displayedWeekday = new Date(`${apiDate}T12:00:00`).getDay();

    assert.equal(apiDate, expectedDate, `date changed while serializing ${expectedDate}`);
    assert.equal(displayedWeekday, expectedWeekday, `${apiDate} should display as ${weekdayNames[expectedWeekday]}`);
    byWeekday[expectedWeekday].push(apiDate);
  }

  assert.deepEqual(byWeekday[0], ["2026-11-15", "2026-11-22", "2026-11-29"]);
  assert.deepEqual(byWeekday[3], ["2026-11-11", "2026-11-18", "2026-11-25"]);
  assert.ok(byWeekday.every((dates) => dates.length === 3), "all seven weekdays should appear three times");
});

test("occurrence generation uses PostgreSQL Sunday-zero DOW values without timezone conversion", () => {
  assert.match(serviceSource, /EXTRACT\(DOW FROM occurrence\.session_date\)::int = s\.day_of_week/);
  assert.match(serviceSource, /generate_series\([\s\S]*?s\.starts_on[\s\S]*?INTERVAL '1 day'/);
  assert.doesNotMatch(serviceSource, /AT TIME ZONE[^\n]*occurrence\.session_date/);
});
