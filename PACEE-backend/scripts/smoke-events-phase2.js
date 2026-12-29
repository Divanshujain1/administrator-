import { sql } from "../src/config/db.js";
import {
  createEvent,
  registerForEvent,
  cancelRegistration,
  isFreeMailDomain,
} from "../src/services/events.service.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const [user] = await sql`
  SELECT id FROM users WHERE deleted_at IS NULL LIMIT 1
`;
if (!user) {
  console.log("SKIP: no users in DB");
  process.exit(0);
}
const userId = user.id;
console.log("user", userId);

assert(isFreeMailDomain("gmail.com"), "gmail blocked");
assert(!isFreeMailDomain("acme.in"), "acme allowed");

let rejected = false;
try {
  await createEvent(userId, {
    title: "Bad corp event",
    type: "corporate-league",
    sport: "Football",
    city: "Pune",
    venue: "Test",
    date: "2026-12-01",
    startTime: "10:00",
    endTime: "12:00",
    capacity: 2,
    visibility: "company_only",
    companyDomain: "gmail.com",
  });
} catch (e) {
  rejected = e.code === "VALIDATION";
  console.log("free-mail reject:", e.message);
}
assert(rejected, "expected free-mail rejection");

const event = await createEvent(userId, {
  title: "Phase2 Smoke Pickup",
  type: "pacee-organised-match",
  sport: "Football",
  city: "Pune",
  venue: "Smoke Turf",
  date: "2026-12-15",
  startTime: "08:00",
  endTime: "09:30",
  capacity: 1,
  fee: 0,
  visibility: "public",
  description: "smoke test",
});
console.log("created", event.id, event.capacity);

const regDetails = {
  role: "player",
  fullName: "Smoke Tester",
  phone: "+919876543210",
  email: "smoke@example.com",
  emergencyContact: "Parent · +919811122233",
  notes: "smoke",
  consentAccepted: true,
};
const reg = await registerForEvent(userId, event.id, regDetails);
assert(reg.event.registeredCount === 1, "count 1");
assert(reg.event.myRole === "player", "myRole player");
assert(reg.event.status === "full", "full after capacity 1");
console.log("registered player, status", reg.event.status);

let already = false;
try {
  await registerForEvent(userId, event.id, regDetails);
} catch (e) {
  already = e.code === "ALREADY_REGISTERED";
}
assert(already, "already registered");

const cancelled = await cancelRegistration(userId, event.id);
assert(cancelled.event.registeredCount === 0, "count 0");
assert(cancelled.event.status === "open", "reopened");
console.log("cancelled, status", cancelled.event.status);

const viewerReg = await registerForEvent(userId, event.id, {
  ...regDetails,
  role: "viewer",
});
assert(viewerReg.event.myRole === "viewer", "viewer");
const upgraded = await registerForEvent(userId, event.id, {
  ...regDetails,
  role: "player",
});
assert(upgraded.upgraded === true, "upgraded");
assert(upgraded.event.myRole === "player", "player after upgrade");
assert(upgraded.event.status === "full", "full again");
console.log("viewer->player ok");

await cancelRegistration(userId, event.id);
await sql`UPDATE events SET status = 'cancelled' WHERE id = ${event.id}::uuid`;
console.log("PHASE2_SMOKE_OK");
process.exit(0);
