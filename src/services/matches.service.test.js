import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// Must run before importing db.js (directly or transitively) — see
// bookings.service.test.js for why this has to happen ahead of any static
// import of a module that touches db.js.
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = TEST_DATABASE_URL;

let sql;
let createMatch, createJoinRequest, respondToJoinRequest, getMatchById, canAccessMatchRealtime;
let moveMatchPlayerToBench, inviteMatchBenchPlayer, respondToBenchInvitation;
let dbReachable = true;

try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
} catch {
  dbReachable = false;
}

let updateMatch;

if (dbReachable) {
  ({
    createMatch,
    createJoinRequest,
    respondToJoinRequest,
    getMatchById,
    canAccessMatchRealtime,
    moveMatchPlayerToBench,
    inviteMatchBenchPlayer,
    respondToBenchInvitation,
    updateMatch,
  } = await import("./matches.service.js"));
}

const creatorId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const requesterA = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const requesterB = "cccccccc-cccc-cccc-cccc-cccccccccccc";
const requesterC = "dddddddd-dddd-dddd-dddd-dddddddddddd";

let sportName;

before(async () => {
  if (!dbReachable) return;

  await sql`DELETE FROM match_join_requests WHERE requester_id IN (${requesterA}, ${requesterB}, ${requesterC})`;
  await sql`DELETE FROM matches WHERE creator_id = ${creatorId}`;
  await sql`DELETE FROM users WHERE id IN (${creatorId}, ${requesterA}, ${requesterB}, ${requesterC})`;

  const sportRows = await sql`SELECT name FROM sports LIMIT 1`;
  sportName = sportRows[0].name;

  for (const [id, uid] of [
    [creatorId, "fb-creator-matches-concurrency-test"],
    [requesterA, "fb-a-matches-concurrency-test"],
    [requesterB, "fb-b-matches-concurrency-test"],
    [requesterC, "fb-c-matches-concurrency-test"],
  ]) {
    await sql`INSERT INTO users (id, firebase_uid, display_name) VALUES (${id}, ${uid}, 'Test User')`;
  }
});

after(async () => {
  if (!dbReachable) return;

  await sql`DELETE FROM match_join_requests WHERE requester_id IN (${requesterA}, ${requesterB}, ${requesterC})`;
  await sql`DELETE FROM matches WHERE creator_id = ${creatorId}`;
  await sql`DELETE FROM users WHERE id IN (${creatorId}, ${requesterA}, ${requesterB}, ${requesterC})`;
});

test(
  "concurrent accepts for the LAST slot: exactly one succeeds, the other gets MATCH_FULL, current_players never exceeds max_players",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    // max_players = 2, current_players starts at 1 (the creator) — exactly
    // one more player can join, so requesterA and requesterB race for it.
    const match = await createMatch({
      creatorId,
      sportName,
      title: "Concurrency test match",
      matchType: "casual",
      matchDate: "2030-01-01",
      startTime: "18:00",
      endTime: "19:00",
      timeFlexible: false,
      maxPlayers: 2,
      skillLevel: "intermediate",
      visibility: "public",
      groupId: null,
    });

    const reqA = await createJoinRequest(match.id, requesterA);
    const reqB = await createJoinRequest(match.id, requesterB);

    // Fire both accepts truly concurrently — both requests race for the single
    // remaining slot. This exercises the atomic guarded UPDATE in
    // respondToJoinRequest (a single CTE-based UPDATE ... WHERE
    // current_players < max_players), not just the code path in isolation.
    const results = await Promise.allSettled([
      respondToJoinRequest(reqA.joinRequest.id, creatorId, "accept"),
      respondToJoinRequest(reqB.joinRequest.id, creatorId, "accept"),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1, "exactly one accept must succeed");
    assert.equal(rejected.length, 1, "exactly one accept must fail");
    assert.equal(
      rejected[0].reason.message,
      "MATCH_FULL",
      "the loser must fail with MATCH_FULL, not a generic error",
    );

    const finalMatch = await getMatchById(match.id, creatorId);
    assert.equal(
      finalMatch.currentPlayers,
      finalMatch.maxPlayers,
      "current_players must land exactly at max_players, never over",
    );
    assert.equal(finalMatch.status, "full", "match must flip to full");
  },
);

test(
  "a third join request for an already-full match is rejected (status is no longer open — MATCH_NOT_OPEN — even before the capacity check)",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const matches = await sql`
      SELECT id FROM matches WHERE creator_id = ${creatorId} ORDER BY created_at DESC LIMIT 1
    `;
    const matchId = matches[0].id;

    await assert.rejects(
      () => createJoinRequest(matchId, requesterC),
      (err) => {
        assert.equal(err.message, "MATCH_NOT_OPEN");
        return true;
      },
    );
  },
);

test(
  "concurrent requests cannot exceed the two-free-requests weekly quota",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const makeQuotaMatch = (title) =>
      createMatch({
        creatorId,
        sportName,
        title,
        matchType: "casual",
        matchDate: "2030-02-01",
        startTime: "18:00",
        endTime: "19:00",
        timeFlexible: false,
        maxPlayers: 8,
        skillLevel: "intermediate",
        visibility: "public",
      });

    const firstMatch = await makeQuotaMatch("Quota: first free request");
    const secondMatch = await makeQuotaMatch("Quota: concurrent request A");
    const thirdMatch = await makeQuotaMatch("Quota: concurrent request B");
    await createJoinRequest(firstMatch.id, requesterA);

    const results = await Promise.allSettled([
      createJoinRequest(secondMatch.id, requesterA),
      createJoinRequest(thirdMatch.id, requesterA),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");

    assert.equal(fulfilled.length, 1, "only one concurrent request can use the last free slot");
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.message, "COMMITMENT_DEPOSIT_REQUIRED");
  },
);

test(
  "the Monday IST quota boundary is inclusive and requests before it do not count",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const makeQuotaMatch = (title) =>
      createMatch({
        creatorId,
        sportName,
        title,
        matchType: "casual",
        matchDate: "2030-02-02",
        startTime: "18:00",
        endTime: "19:00",
        timeFlexible: false,
        maxPlayers: 8,
        skillLevel: "intermediate",
        visibility: "public",
      });

    const boundaryMatch = await makeQuotaMatch("Quota: Monday boundary");
    const priorWeekMatch = await makeQuotaMatch("Quota: prior week");
    const nextMatch = await makeQuotaMatch("Quota: boundary check");
    const boundaryRequest = await createJoinRequest(boundaryMatch.id, requesterC);
    const priorWeekRequest = await createJoinRequest(priorWeekMatch.id, requesterC);

    await sql`
      UPDATE match_join_requests
      SET created_at = (
            date_trunc('week', NOW() AT TIME ZONE 'Asia/Kolkata')
            AT TIME ZONE 'Asia/Kolkata'
          )
      WHERE id = ${boundaryRequest.joinRequest.id}::uuid
    `;
    await sql`
      UPDATE match_join_requests
      SET created_at = (
            date_trunc('week', NOW() AT TIME ZONE 'Asia/Kolkata')
            AT TIME ZONE 'Asia/Kolkata'
          ) - INTERVAL '1 millisecond'
      WHERE id = ${priorWeekRequest.joinRequest.id}::uuid
    `;

    const result = await createJoinRequest(nextMatch.id, requesterC);
    assert.equal(
      result.freeJoinsUsed,
      2,
      "the exact Monday boundary request counts; the prior-week request does not",
    );
  },
);

test(
  "only the creator and accepted participants can access a match realtime room",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const match = await createMatch({
      creatorId: requesterA,
      sportName,
      title: "Realtime room authorization test",
      matchType: "casual",
      matchDate: "2030-02-03",
      startTime: "18:00",
      endTime: "19:00",
      timeFlexible: false,
      maxPlayers: 2,
      skillLevel: "intermediate",
      visibility: "public",
    });

    assert.equal(await canAccessMatchRealtime(match.id, requesterA), true);
    assert.equal(await canAccessMatchRealtime(match.id, requesterB), false);

    const request = await createJoinRequest(match.id, requesterB);
    assert.equal(await canAccessMatchRealtime(match.id, requesterB), false);
    await respondToJoinRequest(request.joinRequest.id, requesterA, "accept");
    assert.equal(await canAccessMatchRealtime(match.id, requesterB), true);
    assert.equal(await canAccessMatchRealtime(match.id, requesterC), false);
  },
);

test(
  "organizer can bench an accepted player and invite a pending applicant into the opened slot",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const match = await createMatch({ creatorId, sportName, title: "Bench flow test", matchType: "casual", matchDate: "2030-02-04", startTime: "18:00", endTime: "19:00", timeFlexible: false, maxPlayers: 2, skillLevel: "intermediate", visibility: "public" });
    const first = await createJoinRequest(match.id, requesterA);
    const replacement = await createJoinRequest(match.id, requesterB);
    await respondToJoinRequest(first.joinRequest.id, creatorId, "accept");
    await moveMatchPlayerToBench(match.id, creatorId, requesterA);
    await inviteMatchBenchPlayer(match.id, creatorId, requesterB);
    const accepted = await respondToBenchInvitation(match.id, requesterB, "accept");
    assert.equal(accepted.accepted, true);
    const state = await sql`SELECT current_players, status FROM matches WHERE id = ${match.id}`;
    assert.equal(Number(state[0].current_players), 2);
    assert.equal(state[0].status, "full");
    const statuses = await sql`SELECT requester_id, status FROM match_join_requests WHERE match_id = ${match.id}`;
    assert.equal(statuses.find((row) => row.requester_id === requesterA).status, "benched");
    assert.equal(statuses.find((row) => row.requester_id === requesterB).status, "accepted");
    assert.equal(await canAccessMatchRealtime(match.id, requesterA), false);
    assert.equal(await canAccessMatchRealtime(match.id, requesterB), true);
  },
);

// ── Match duration validation, exercised through the real createMatch/
// updateMatch service functions (end-to-end, real DB) — the unit-level
// coverage for the validation logic itself lives in utils/matchDuration.test.js.

test(
  "createMatch rejects a 1-minute Badminton match with DURATION_TOO_SHORT",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    await assert.rejects(
      () =>
        createMatch({
          creatorId,
          sportName: "Badminton",
          matchType: "casual",
          matchDate: "2030-01-02",
          startTime: "18:00",
          endTime: "18:01",
          maxPlayers: 4,
          visibility: "public",
        }),
      (err) => {
        assert.equal(err.message, "DURATION_TOO_SHORT");
        assert.equal(err.minDuration, 40);
        return true;
      },
    );
  },
);

test(
  "createMatch accepts a 40-minute Badminton match",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const match = await createMatch({
      creatorId,
      sportName: "Badminton",
      matchType: "casual",
      matchDate: "2030-01-02",
      startTime: "18:00",
      endTime: "18:40",
      maxPlayers: 4,
      visibility: "public",
    });
    assert.ok(match.id);
  },
);

test(
  "updateMatch rejects shrinking an existing match's endTime below the sport minimum",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    const match = await createMatch({
      creatorId,
      sportName: "Football",
      matchType: "casual",
      matchDate: "2030-01-03",
      startTime: "10:00",
      endTime: "11:00",
      maxPlayers: 10,
      visibility: "public",
    });

    // Only endTime is sent — updateMatch must validate against the
    // EFFECTIVE duration (existing startTime + new endTime), not just the
    // field that was actually provided in this partial update.
    await assert.rejects(
      () => updateMatch(match.id, creatorId, { endTime: "10:30" }),
      (err) => {
        assert.equal(err.message, "DURATION_TOO_SHORT");
        assert.equal(err.minDuration, 60);
        return true;
      },
    );
  },
);
