// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { randomUUID } from "crypto";

// const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
// process.env.DATABASE_URL = TEST_DATABASE_URL;

// let sql;
// let merger;
// let skipReason;
// try {
//   ({ sql } = await import("../config/db.js"));
//   await sql`SELECT 1`;
//   const schema = await sql`SELECT to_regclass('match_merge_offers') AS offers, to_regprocedure('decide_match_merge_offer(uuid,uuid,text)') AS decision_fn`;
//   if (!schema[0]?.offers || !schema[0]?.decision_fn) skipReason = "Merger migration is not applied";
//   else merger = await import("./matchToMatchMerge.service.js");
// } catch {
//   skipReason = "Disposable test database is not running";
// }

// test("two organiser accepts atomically create a canonical match and isolated conversation", { skip: skipReason }, async () => {
//   const users = Array.from({ length: 4 }, () => randomUUID());
//   const matches = [randomUUID(), randomUUID(), randomUUID()];
//   let offerId;
//   let canonicalId;
//   let conversations = [];
//   const cleanup = async () => {
//     if (offerId) {
//       await sql`DELETE FROM notification_outbox WHERE reference_id IN (${offerId}::uuid, ${canonicalId}::uuid)`;
//       await sql`DELETE FROM notifications WHERE event_key LIKE ${"match-merge:" + offerId + ":%"}`;
//       await sql`DELETE FROM match_merge_offer_events WHERE offer_id = ${offerId}::uuid`;
//       await sql`DELETE FROM match_merge_sources WHERE offer_id = ${offerId}::uuid`;
//       await sql`DELETE FROM match_merge_offer_decisions WHERE offer_id = ${offerId}::uuid`;
//       await sql`DELETE FROM match_merge_reservations WHERE offer_id = ${offerId}::uuid`;
//       await sql`DELETE FROM match_merge_offers WHERE id = ${offerId}::uuid`;
//     }
//     if (conversations.length) await sql`DELETE FROM conversations WHERE id = ANY(${conversations}::uuid[])`;
//     await sql`DELETE FROM match_join_requests WHERE match_id = ANY(${[...matches, canonicalId].filter(Boolean)}::uuid[])`;
//     await sql`DELETE FROM matches WHERE id = ANY(${matches}::uuid[])`;
//     if (canonicalId) await sql`DELETE FROM matches WHERE id = ${canonicalId}::uuid`;
//     await sql`DELETE FROM users WHERE id = ANY(${users}::uuid[])`;
//   };

//   try {
//     for (const [i, id] of users.entries()) {
//       await sql`INSERT INTO users (id, firebase_uid, display_name)
//         VALUES (${id}, ${"group-merger-" + randomUUID()}, ${"Merger " + i})`;
//     }
//     const sports = await sql`SELECT id FROM sports ORDER BY id LIMIT 1`;
//     assert.ok(sports.length);
//     const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
//     const oldConversations = [];
//     for (let i = 0; i < 2; i++) {
//       const conversation = randomUUID();
//       oldConversations.push(conversation);
//       conversations.push(conversation);
//       await sql`INSERT INTO matches(id, creator_id, sport_id, title, match_type, match_date, start_time,
//         end_time, max_players, current_players, skill_level, deposit_amount, visibility,
//         latitude, longitude, status)
//         VALUES (${matches[i]}, ${users[i]}, ${sports[0].id}, ${"Source " + i}, 'casual',
//           ${date}::date, ${i ? "18:45" : "18:00"}::time, '20:00', 4, 2, 'intermediate',
//           ${i ? 20 : 10}, 'public', 18.5204, ${i ? 73.8570 : 73.8567}, 'open')`;
//       await sql`INSERT INTO match_join_requests(match_id, requester_id, status)
//         VALUES (${matches[i]}, ${users[2]}, 'accepted')`;
//       await sql`INSERT INTO conversations(id, type, name, match_id, created_by)
//         VALUES (${conversation}, 'group', ${"Old " + i}, ${matches[i]}, ${users[i]})`;
//     }
//     await sql`INSERT INTO matches(id, creator_id, sport_id, title, match_type, match_date, start_time,
//       end_time, max_players, current_players, skill_level, deposit_amount, visibility,
//       latitude, longitude, status)
//       SELECT ${matches[2]}, ${users[0]}, s.id, 'Same organiser candidate', 'casual',
//         ${date}::date, '18:15'::time, '20:00', 4, 1, 'intermediate', 10,
//         'public', 18.5205, 73.8568, 'open'
//       FROM sports s WHERE s.id = (SELECT id FROM sports ORDER BY id LIMIT 1)`;
//     await sql`INSERT INTO match_join_requests(match_id, requester_id, status)
//       VALUES (${matches[0]}, ${users[3]}, 'pending')`;

//     const candidates = await merger.listCandidates(users[0], matches[0]);
//     assert.ok(candidates.candidates.some((candidate) => candidate.id === matches[1]));
//     assert.ok(!candidates.candidates.some((candidate) => candidate.id === matches[2]));

//     const offer = await merger.createOffer({
//       userId: users[0], matchId: matches[0], counterpartMatchId: matches[1], idempotencyKey: randomUUID(),
//     });
//     offerId = offer.id;
//     assert.equal((await merger.decideOffer(users[0], offerId, "accept")).state, "accepted_by_one");
//     const result = await merger.decideOffer(users[1], offerId, "accept");
//     assert.equal(result.state, "completed");
//     canonicalId = result.canonicalMatchId;

//     const canonical = await sql`SELECT creator_id, status, current_players, max_players, merge_deposit_warning
//       FROM matches WHERE id = ${canonicalId}::uuid`;
//     assert.equal(canonical[0].creator_id, users[0]);
//     assert.equal(canonical[0].status, "open");
//     assert.equal(canonical[0].current_players, 3);
//     assert.equal(canonical[0].max_players, 7);
//     assert.equal(canonical[0].merge_deposit_warning, true);

//     const sources = await sql`SELECT status, merged_into_match_id FROM matches WHERE id = ANY(${matches}::uuid[])`;
//     assert.ok(sources.every((row) => row.status === "merged" && row.merged_into_match_id === canonicalId));
//     const pending = await sql`SELECT status FROM match_join_requests WHERE match_id = ${matches[0]} AND requester_id = ${users[3]}`;
//     assert.equal(pending[0].status, "rejected");
//     const newConversation = await sql`SELECT id FROM conversations WHERE match_id = ${canonicalId}::uuid`;
//     assert.equal(newConversation.length, 1);
//     assert.ok(!oldConversations.includes(newConversation[0].id));
//     const participants = await sql`SELECT user_id FROM conversation_participants WHERE conversation_id = ${newConversation[0].id}`;
//     assert.deepEqual(new Set(participants.map((row) => row.user_id)), new Set([users[0], users[1], users[2]]));
//   } finally {
//     await cleanup();
//   }
// });
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";

process.env.DATABASE_URL = TEST_DATABASE_URL;

let sql;
let merger;
let skipReason;

try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;

  const schema = await sql`
    SELECT
      to_regclass('match_merge_offers') AS offers,
      to_regprocedure(
        'decide_match_merge_offer(uuid,uuid,text)'
      ) AS decision_fn
  `;

  if (!schema[0]?.offers || !schema[0]?.decision_fn) {
    skipReason = "Merger migration is not applied";
  } else {
    merger = await import("./matchToMatchMerge.service.js");
  }
} catch {
  skipReason = "Disposable test database is not running";
}

test(
  "two organiser accepts atomically create a canonical match and isolated conversation",
  { skip: skipReason },
  async () => {
    const users = Array.from({ length: 4 }, () => randomUUID());
    const matches = [randomUUID(), randomUUID(), randomUUID()];

    let offerId;
    let canonicalId;
    const conversations = [];

    const cleanup = async () => {
      if (offerId) {
        await sql`
          DELETE FROM notification_outbox
          WHERE reference_id IN (
            ${offerId}::uuid,
            ${canonicalId ?? offerId}::uuid
          )
        `;

        await sql`
          DELETE FROM notifications
          WHERE event_key LIKE ${"match-merge:" + offerId + ":%"}
        `;

        await sql`
          DELETE FROM match_merge_offer_events
          WHERE offer_id = ${offerId}::uuid
        `;

        await sql`
          DELETE FROM match_merge_sources
          WHERE offer_id = ${offerId}::uuid
        `;

        await sql`
          DELETE FROM match_merge_offer_decisions
          WHERE offer_id = ${offerId}::uuid
        `;

        await sql`
          DELETE FROM match_merge_reservations
          WHERE offer_id = ${offerId}::uuid
        `;

        await sql`
          DELETE FROM match_merge_offers
          WHERE id = ${offerId}::uuid
        `;
      }

      if (conversations.length) {
        await sql`
          DELETE FROM conversations
          WHERE id = ANY(${conversations}::uuid[])
        `;
      }

      // Remove requests for both source matches and the canonical match.
      await sql`
        DELETE FROM match_join_requests
        WHERE match_id = ANY(
          ${[...matches, canonicalId].filter(Boolean)}::uuid[]
        )
      `;

      // Delete source matches before the canonical match they reference.
      await sql`
        DELETE FROM matches
        WHERE id = ANY(${matches}::uuid[])
      `;

      if (canonicalId) {
        await sql`
          DELETE FROM matches
          WHERE id = ${canonicalId}::uuid
        `;
      }

      await sql`
        DELETE FROM users
        WHERE id = ANY(${users}::uuid[])
      `;
    };

    try {
      for (const [i, id] of users.entries()) {
        await sql`
          INSERT INTO users (id, firebase_uid, display_name)
          VALUES (
            ${id},
            ${"group-merger-" + randomUUID()},
            ${"Merger " + i}
          )
        `;
      }

      const sports = await sql`
        SELECT id FROM sports ORDER BY id LIMIT 1
      `;

      assert.ok(sports.length, "A sport must exist for the test");

      const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

      for (let i = 0; i < 2; i++) {
        const conversationId = randomUUID();
        conversations.push(conversationId);

        await sql`
          INSERT INTO matches (
            id, creator_id, sport_id, title, match_type,
            match_date, start_time, end_time, max_players,
            current_players, skill_level, deposit_amount,
            visibility, latitude, longitude, status
          )
          VALUES (
            ${matches[i]}, ${users[i]}, ${sports[0].id},
            ${"Source " + i}, 'casual',
            ${date}::date,
            ${i ? "18:45" : "18:00"}::time,
            '20:00', 4, 2, 'intermediate',
            ${i ? 20 : 10}, 'public',
            18.5204, ${i ? 73.857 : 73.8567}, 'open'
          )
        `;

        // The same participant belongs to both source matches.
        await sql`
          INSERT INTO match_join_requests (
            match_id, requester_id, status
          )
          VALUES (${matches[i]}, ${users[2]}, 'accepted')
        `;

        await sql`
          INSERT INTO conversations (
            id, type, name, match_id, created_by
          )
          VALUES (
            ${conversationId}, 'group',
            ${"Old " + i}, ${matches[i]}, ${users[i]}
          )
        `;
      }

      // This match has the same organiser as source match 0.
      // It must not be offered as a merge candidate.
      await sql`
        INSERT INTO matches (
          id, creator_id, sport_id, title, match_type,
          match_date, start_time, end_time, max_players,
          current_players, skill_level, deposit_amount,
          visibility, latitude, longitude, status
        )
        SELECT
          ${matches[2]}, ${users[0]}, s.id,
          'Same organiser candidate', 'casual',
          ${date}::date, '18:15'::time, '20:00',
          4, 1, 'intermediate', 10,
          'public', 18.5205, 73.8568, 'open'
        FROM sports s
        WHERE s.id = (
          SELECT id FROM sports ORDER BY id LIMIT 1
        )
      `;

      await sql`
        INSERT INTO match_join_requests (
          match_id, requester_id, status
        )
        VALUES (${matches[0]}, ${users[3]}, 'pending')
      `;

      const candidates = await merger.listCandidates(users[0], matches[0]);

      assert.ok(
        candidates.candidates.some((candidate) => candidate.id === matches[1]),
        "The other organiser's eligible match should be a candidate",
      );

      assert.ok(
        !candidates.candidates.some((candidate) => candidate.id === matches[2]),
        "A match owned by the same organiser must not be a candidate",
      );

      const offer = await merger.createOffer({
        userId: users[0],
        matchId: matches[0],
        counterpartMatchId: matches[1],
        idempotencyKey: randomUUID(),
      });

      offerId = offer.id;

      const firstDecision = await merger.decideOffer(users[0], offerId, "accept");

      assert.equal(firstDecision.state, "accepted_by_one");

      const result = await merger.decideOffer(users[1], offerId, "accept");

      assert.equal(result.state, "completed");
      canonicalId = result.canonicalMatchId;

      const canonical = await sql`
        SELECT
          creator_id, status, current_players,
          max_players, merge_deposit_warning
        FROM matches
        WHERE id = ${canonicalId}::uuid
      `;

      assert.equal(canonical.length, 1);
      assert.equal(canonical[0].creator_id, users[0]);
      assert.equal(canonical[0].status, "open");
      assert.equal(canonical[0].current_players, 3);
      assert.equal(canonical[0].max_players, 7);
      assert.equal(canonical[0].merge_deposit_warning, true);

      // Only the two source matches included in the offer should be merged.
      const mergedSources = await sql`
        SELECT status, merged_into_match_id
        FROM matches
        WHERE id = ANY(${matches.slice(0, 2)}::uuid[])
      `;

      assert.equal(mergedSources.length, 2);

      assert.ok(
        mergedSources.every(
          (row) => row.status === "merged" && row.merged_into_match_id === canonicalId,
        ),
        "Both offered source matches should point to the canonical match",
      );

      // The ineligible third match must remain untouched.
      const untouchedMatch = await sql`
        SELECT status, merged_into_match_id
        FROM matches
        WHERE id = ${matches[2]}::uuid
      `;

      assert.equal(untouchedMatch.length, 1);
      assert.equal(untouchedMatch[0].status, "open");
      assert.equal(untouchedMatch[0].merged_into_match_id, null);

      const pending = await sql`
        SELECT status
        FROM match_join_requests
        WHERE match_id = ${matches[0]}::uuid
          AND requester_id = ${users[3]}::uuid
      `;

      assert.equal(pending[0].status, "rejected");

      const newConversation = await sql`
        SELECT id
        FROM conversations
        WHERE match_id = ${canonicalId}::uuid
      `;

      assert.equal(newConversation.length, 1);

      assert.ok(
        !conversations.includes(newConversation[0].id),
        "The canonical match must have a new conversation",
      );

      const participants = await sql`
        SELECT user_id
        FROM conversation_participants
        WHERE conversation_id = ${newConversation[0].id}::uuid
      `;

      assert.deepEqual(
        new Set(participants.map((row) => row.user_id)),
        new Set([users[0], users[1], users[2]]),
      );
    } finally {
      await cleanup();
    }
  },
);

test(
  "match merger offers expire after 60 minutes and cannot be accepted at the expiry boundary",
  { skip: skipReason },
  async () => {
    const users = [randomUUID(), randomUUID()];
    const matches = [randomUUID(), randomUUID()];
    let offerId;

    const cleanup = async () => {
      if (offerId) {
        await sql`DELETE FROM notification_outbox WHERE reference_id = ${offerId}::uuid`;
        await sql`DELETE FROM match_merge_offer_events WHERE offer_id = ${offerId}::uuid`;
        await sql`DELETE FROM match_merge_offer_decisions WHERE offer_id = ${offerId}::uuid`;
        await sql`DELETE FROM match_merge_reservations WHERE offer_id = ${offerId}::uuid`;
        await sql`DELETE FROM match_merge_offers WHERE id = ${offerId}::uuid`;
      }
      await sql`DELETE FROM matches WHERE id = ANY(${matches}::uuid[])`;
      await sql`DELETE FROM users WHERE id = ANY(${users}::uuid[])`;
    };

    try {
      for (const [index, id] of users.entries()) {
        await sql`
          INSERT INTO users (id, firebase_uid, display_name)
          VALUES (${id}::uuid, ${`merge-expiry-${randomUUID()}`}, ${`Expiry test ${index}`})
        `;
      }
      const sports = await sql`SELECT id FROM sports ORDER BY id LIMIT 1`;
      assert.ok(sports.length, "A sport must exist for the test");
      const matchDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);

      for (let index = 0; index < matches.length; index += 1) {
        await sql`
          INSERT INTO matches (
            id, creator_id, sport_id, title, match_type,
            match_date, start_time, end_time, max_players,
            current_players, skill_level, deposit_amount,
            visibility, latitude, longitude, city, status
          ) VALUES (
            ${matches[index]}::uuid, ${users[index]}::uuid, ${sports[0].id},
            ${`Expiry test match ${index}`}, 'casual',
            ${matchDate}::date, ${index === 0 ? "18:00" : "18:45"}::time,
            '20:00', 4, 1, 'intermediate', 10,
            'public', 18.5204, ${index === 0 ? 73.8567 : 73.8570}, 'Pune', 'open'
          )
        `;
      }

      const offer = await merger.createOffer({
        userId: users[0],
        matchId: matches[0],
        counterpartMatchId: matches[1],
        idempotencyKey: randomUUID(),
      });
      offerId = offer.id;

      const lifetimeRows = await sql`
        SELECT EXTRACT(EPOCH FROM (expires_at - created_at)) / 60 AS lifetime_minutes
        FROM match_merge_offers WHERE id = ${offerId}::uuid
      `;
      assert.ok(Math.abs(Number(lifetimeRows[0].lifetime_minutes) - 60) < 0.01);

      await sql`
        UPDATE match_merge_offers SET expires_at = NOW()
        WHERE id = ${offerId}::uuid
      `;
      const decision = await merger.decideOffer(users[1], offerId, "accept");
      assert.equal(decision.state, "expired");

      const reservations = await sql`
        SELECT 1 FROM match_merge_reservations WHERE offer_id = ${offerId}::uuid
      `;
      assert.deepEqual(reservations, []);
    } finally {
      await cleanup();
    }
  },
);
