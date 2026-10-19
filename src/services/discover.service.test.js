import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import dotenv from "dotenv";

// Load .env before reading DATABASE_URL (same DB the app uses).
dotenv.config();

const hostnameOf = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

/** Discover DB tests use the app DATABASE_URL (Neon or local). */
const DATABASE_URL = process.env.DATABASE_URL?.trim() || "";
const skipReason = !DATABASE_URL ? "DATABASE_URL is not set" : null;

if (DATABASE_URL) {
  const testHost = hostnameOf(DATABASE_URL);
  const prodUrl = process.env.PRODUCTION_DATABASE_URL?.trim();
  const prodHost = prodUrl ? hostnameOf(prodUrl) : null;
  const isLocal =
    testHost === "localhost" || testHost === "127.0.0.1" || testHost === "::1";
  const isNeon = /\.neon\.tech$/i.test(testHost || "");

  if (prodHost && testHost && testHost === prodHost) {
    throw new Error(
      "Refusing to run Discover DB tests: DATABASE_URL host matches PRODUCTION_DATABASE_URL",
    );
  }
  if (!isLocal && !isNeon) {
    throw new Error(
      `Refusing to run Discover DB tests: unexpected host "${testHost}" (expected Neon or localhost)`,
    );
  }

  console.log(
    `Discover tests targeting host=${testHost} (credentials redacted)`,
  );
}

let sql;
let getDiscoverPlayers;
let searchPlayersByName;
let recordSwipe;
let declineConnectionRequest;
let getUserConnections;
let createBlock, removeBlock;
let dbReachable = Boolean(DATABASE_URL);
let dbSkipDetail = skipReason;

if (dbReachable) {
  try {
    ({ sql } = await import("../config/db.js"));
    await sql`SELECT 1`;
    const [identity] = await sql`SELECT current_database() AS db`;
    console.log(`Discover tests connected to database=${identity?.db}`);
  } catch (err) {
    dbReachable = false;
    dbSkipDetail = `DATABASE_URL unreachable: ${err?.message || "connect failed"}`;
  }
}

if (dbReachable) {
  ({
    getDiscoverPlayers,
    searchPlayersByName,
    recordSwipe,
    declineConnectionRequest,
    getUserConnections,
  } = await import("./discover.service.js"));
  ({ createBlock, removeBlock } = await import("./blocks.service.js"));
}

const dbUnavailable = (t) => {
  if (!dbReachable) return t.skip(dbSkipDetail || "DB not reachable");
  return false;
};

const viewer = "dddd0001-0000-0000-0000-000000000001";
const blockedByViewer = "dddd0002-0000-0000-0000-000000000002";
const blockerOfViewer = "dddd0003-0000-0000-0000-000000000003";
const unrelated = "dddd0004-0000-0000-0000-000000000004";
const requester = "dddd0005-0000-0000-0000-000000000005";
const recipient = "dddd0006-0000-0000-0000-000000000006";
const displayOnly = "dddd0007-0000-0000-0000-000000000007";
const noSportUser = "dddd0008-0000-0000-0000-000000000008";
const remoteCity = "dddd0009-0000-0000-0000-000000000009";
const softDeleted = "dddd000a-0000-0000-0000-00000000000a";
const blankName = "dddd000b-0000-0000-0000-00000000000b";

const allUserIds = [
  viewer,
  blockedByViewer,
  blockerOfViewer,
  unrelated,
  requester,
  recipient,
  displayOnly,
  noSportUser,
  remoteCity,
  softDeleted,
  blankName,
];

const cleanup = async () => {
  await sql`DELETE FROM user_blocks WHERE blocker_id = ANY(${allUserIds}::uuid[]) OR blocked_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${allUserIds}::uuid[]) OR swipee_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM connection_requests WHERE requester_id = ANY(${allUserIds}::uuid[]) OR recipient_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM play_calls WHERE sender_id = ANY(${allUserIds}::uuid[]) OR recipient_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM player_connections WHERE user1_id = ANY(${allUserIds}::uuid[]) OR user2_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM user_sports WHERE user_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM profiles WHERE user_id = ANY(${allUserIds}::uuid[])`;
  await sql`DELETE FROM users WHERE id = ANY(${allUserIds}::uuid[])`;
};

let badmintonSportId;

const swipeRow = async (swiperId, swipeeId) => {
  const [row] = await sql`
    SELECT direction FROM player_swipes
    WHERE swiper_id = ${swiperId}::uuid AND swipee_id = ${swipeeId}::uuid
  `;
  return row ?? null;
};

before(async () => {
  if (!dbReachable) return;
  await cleanup();
  badmintonSportId = (await sql`SELECT id FROM sports WHERE name = 'Badminton' LIMIT 1`)[0].id;

  const seed = [
    { id: viewer, name: "Viewer", first: "Viewer", last: "One", city: "Delhi", sports: true },
    {
      id: blockedByViewer,
      name: "Blocked",
      first: "Blocked",
      last: "Target",
      city: "Delhi",
      sports: true,
    },
    {
      id: blockerOfViewer,
      name: "Blocker",
      first: "Blocker",
      last: "Person",
      city: "Delhi",
      sports: true,
    },
    {
      id: unrelated,
      name: "Unrelated",
      first: "Unrelated",
      last: "Player",
      city: "Delhi",
      sports: true,
    },
    {
      id: requester,
      name: "Requester",
      first: "Alex",
      last: "Requester",
      city: "Delhi",
      sports: true,
    },
    {
      id: recipient,
      name: "Recipient",
      first: "Blake",
      last: "Recipient",
      city: "Delhi",
      sports: true,
    },
    {
      id: displayOnly,
      name: "ZedGhostHandle",
      first: null,
      last: null,
      city: null,
      sports: false,
    },
    {
      id: noSportUser,
      name: "NoSport",
      first: "Sportless",
      last: "User",
      city: "Delhi",
      sports: false,
    },
    {
      id: remoteCity,
      name: "Remote",
      first: "Remote",
      last: "Traveler",
      city: "São Paulo",
      sports: true,
    },
    {
      id: softDeleted,
      name: "GoneUser",
      first: "Gone",
      last: "User",
      city: "Delhi",
      sports: true,
      deleted: true,
    },
    {
      id: blankName,
      name: "   ",
      first: null,
      last: null,
      city: null,
      sports: false,
    },
  ];

  for (const row of seed) {
    await sql`
      INSERT INTO users (id, firebase_uid, display_name)
      VALUES (${row.id}, ${"fb-disc-" + row.id}, ${row.name})
    `;
    if (row.deleted) {
      await sql`UPDATE users SET deleted_at = NOW() WHERE id = ${row.id}::uuid`;
    }
    if (row.first != null) {
      await sql`
        INSERT INTO profiles (user_id, first_name, last_name, city)
        VALUES (${row.id}, ${row.first}, ${row.last}, ${row.city})
      `;
    } else {
      await sql`INSERT INTO profiles (user_id, city) VALUES (${row.id}, ${row.city})`;
    }
    if (row.sports) {
      await sql`INSERT INTO user_sports (user_id, sport_id) VALUES (${row.id}, ${badmintonSportId})`;
    }
  }
});

after(async () => {
  if (!dbReachable) return;
  await cleanup();
});

test("Discover excludes a user the viewer has blocked (Phase P11.8)", async (t) => {
  if (dbUnavailable(t)) return;
  await createBlock(viewer, blockedByViewer);

  const results = await getDiscoverPlayers(viewer);
  assert.ok(!results.some((p) => p.id === blockedByViewer));
  assert.ok(results.some((p) => p.id === unrelated));

  await removeBlock(viewer, blockedByViewer);
});

test("Discover excludes a user who has blocked the viewer, even though the viewer never blocked them", async (t) => {
  if (dbUnavailable(t)) return;
  await createBlock(blockerOfViewer, viewer);

  const results = await getDiscoverPlayers(viewer);
  assert.ok(!results.some((p) => p.id === blockerOfViewer));

  await removeBlock(blockerOfViewer, viewer);
});

test("Discover shows an unblocked user normally (regression check)", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await getDiscoverPlayers(viewer);
  assert.ok(results.some((p) => p.id === unrelated));
  assert.ok(results.some((p) => p.id === blockedByViewer));
});

test("decline clears requester like and keeps recipient pass", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${[requester, recipient]}::uuid[]) OR swipee_id = ANY(${[requester, recipient]}::uuid[])`;
  await sql`DELETE FROM connection_requests WHERE requester_id = ${requester}::uuid AND recipient_id = ${recipient}::uuid`;

  await sql`
    INSERT INTO player_swipes (swiper_id, swipee_id, direction)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'like')
  `;
  const [req] = await sql`
    INSERT INTO connection_requests (requester_id, recipient_id, status)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'pending')
    RETURNING id
  `;

  await declineConnectionRequest(req.id, recipient);

  assert.equal(await swipeRow(requester, recipient), null);
  assert.equal((await swipeRow(recipient, requester))?.direction, "pass");
  const deck = await getDiscoverPlayers(requester);
  assert.ok(deck.some((p) => p.id === recipient));
});

test("decline clears requester superlike and keeps recipient pass", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${[requester, recipient]}::uuid[]) OR swipee_id = ANY(${[requester, recipient]}::uuid[])`;
  await sql`DELETE FROM connection_requests WHERE requester_id = ${requester}::uuid AND recipient_id = ${recipient}::uuid`;

  await sql`
    INSERT INTO player_swipes (swiper_id, swipee_id, direction)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'superlike')
  `;
  const [req] = await sql`
    INSERT INTO connection_requests (requester_id, recipient_id, status)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'pending')
    RETURNING id
  `;

  await declineConnectionRequest(req.id, recipient);

  assert.equal(await swipeRow(requester, recipient), null);
  assert.equal((await swipeRow(recipient, requester))?.direction, "pass");
});

test("reciprocal pass clears opposite positive swipe but keeps caller's pass", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${[requester, recipient]}::uuid[]) OR swipee_id = ANY(${[requester, recipient]}::uuid[])`;

  await sql`
    INSERT INTO player_swipes (swiper_id, swipee_id, direction)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'like')
  `;
  await recordSwipe(recipient, requester, "pass");

  assert.equal(await swipeRow(requester, recipient), null);
  assert.equal((await swipeRow(recipient, requester))?.direction, "pass");
});

test("fresh like can be recorded after previous positive swipe was deleted", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${[requester, recipient]}::uuid[]) OR swipee_id = ANY(${[requester, recipient]}::uuid[])`;

  await sql`
    INSERT INTO player_swipes (swiper_id, swipee_id, direction)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'like')
  `;
  await recordSwipe(recipient, requester, "pass");
  assert.equal(await swipeRow(requester, recipient), null);

  await recordSwipe(requester, recipient, "like");
  assert.equal((await swipeRow(requester, recipient))?.direction, "like");
  assert.equal((await swipeRow(recipient, requester))?.direction, "pass");
});

test("superlike after decline reopens connection request as pending", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ANY(${[requester, recipient]}::uuid[]) OR swipee_id = ANY(${[requester, recipient]}::uuid[])`;
  await sql`DELETE FROM connection_requests WHERE requester_id = ${requester}::uuid AND recipient_id = ${recipient}::uuid`;

  const [req] = await sql`
    INSERT INTO connection_requests (requester_id, recipient_id, status)
    VALUES (${requester}::uuid, ${recipient}::uuid, 'declined')
    RETURNING id
  `;

  const result = await recordSwipe(requester, recipient, "superlike");
  assert.equal(result.status, "request_sent");

  const [row] = await sql`
    SELECT status FROM connection_requests WHERE id = ${req.id}::uuid
  `;
  assert.equal(row.status, "pending");

  const again = await recordSwipe(requester, recipient, "superlike");
  assert.equal(again.status, "request_sent");
  const count = await sql`
    SELECT COUNT(*)::int AS n FROM connection_requests
    WHERE requester_id = ${requester}::uuid AND recipient_id = ${recipient}::uuid
  `;
  assert.equal(count[0].n, 1);
});

test("intentional pass by the caller is not auto-undone", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${viewer}::uuid AND swipee_id = ${unrelated}::uuid`;
  await recordSwipe(viewer, unrelated, "pass");
  assert.equal((await swipeRow(viewer, unrelated))?.direction, "pass");
  const deck = await getDiscoverPlayers(viewer);
  assert.ok(!deck.some((p) => p.id === unrelated));
  const searched = await searchPlayersByName(viewer, "Unrelated");
  assert.ok(searched.some((p) => p.id === unrelated));
  assert.equal((await swipeRow(viewer, unrelated))?.direction, "pass");
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${viewer}::uuid AND swipee_id = ${unrelated}::uuid`;
});

test("search finds a user in a different city", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await searchPlayersByName(viewer, "Remote");
  assert.ok(results.some((p) => p.id === remoteCity));
});

test("search finds a user without sports and returns empty sports array", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await searchPlayersByName(viewer, "Sportless");
  const hit = results.find((p) => p.id === noSportUser);
  assert.ok(hit);
  assert.deepEqual(hit.sports, []);
});

test("search finds display-name-only user without first name", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await searchPlayersByName(viewer, "ZedGhost");
  const hit = results.find((p) => p.id === displayOnly);
  assert.ok(hit);
  assert.equal(hit.displayName, "ZedGhostHandle");
});

test("search finds a user previously passed on", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${viewer}::uuid AND swipee_id = ${unrelated}::uuid`;
  await recordSwipe(viewer, unrelated, "pass");
  const results = await searchPlayersByName(viewer, "Unrelated");
  assert.ok(results.some((p) => p.id === unrelated));
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${viewer}::uuid AND swipee_id = ${unrelated}::uuid`;
});

test("search finds a user who previously liked the caller", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${unrelated}::uuid AND swipee_id = ${viewer}::uuid`;
  await sql`
    INSERT INTO player_swipes (swiper_id, swipee_id, direction)
    VALUES (${unrelated}::uuid, ${viewer}::uuid, 'like')
  `;
  const results = await searchPlayersByName(viewer, "Unrelated");
  assert.ok(results.some((p) => p.id === unrelated));
  await sql`DELETE FROM player_swipes WHERE swiper_id = ${unrelated}::uuid AND swipee_id = ${viewer}::uuid`;
});

test("search finds an existing connection", async (t) => {
  if (dbUnavailable(t)) return;
  const [u1, u2] = [viewer, unrelated].sort();
  await sql`
    INSERT INTO player_connections (user1_id, user2_id, initiator_id)
    VALUES (${u1}::uuid, ${u2}::uuid, ${viewer}::uuid)
    ON CONFLICT (user1_id, user2_id) DO NOTHING
  `;
  const results = await searchPlayersByName(viewer, "Unrelated");
  assert.ok(results.some((p) => p.id === unrelated));
  await sql`DELETE FROM player_connections WHERE user1_id = ${u1}::uuid AND user2_id = ${u2}::uuid`;
});

test("search excludes the authenticated user", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await searchPlayersByName(viewer, "Viewer");
  assert.ok(!results.some((p) => p.id === viewer));
});

test("search excludes blocks in both directions", async (t) => {
  if (dbUnavailable(t)) return;
  await createBlock(viewer, blockedByViewer);
  await createBlock(blockerOfViewer, viewer);

  const results = await searchPlayersByName(viewer, "Blo");
  assert.ok(!results.some((p) => p.id === blockedByViewer));
  assert.ok(!results.some((p) => p.id === blockerOfViewer));

  await removeBlock(viewer, blockedByViewer);
  await removeBlock(blockerOfViewer, viewer);
});

test("search excludes soft-deleted accounts and blank names", async (t) => {
  if (dbUnavailable(t)) return;
  const gone = await searchPlayersByName(viewer, "Gone");
  assert.ok(!gone.some((p) => p.id === softDeleted));
  const blank = await searchPlayersByName(viewer, "fb-disc");
  assert.ok(!blank.some((p) => p.id === blankName));
});

test("search returns empty array for queries shorter than two characters", async (t) => {
  if (dbUnavailable(t)) return;
  assert.deepEqual(await searchPlayersByName(viewer, "U"), []);
  assert.deepEqual(await searchPlayersByName(viewer, " "), []);
});

test("search returns the Discover player-card shape and respects limit", async (t) => {
  if (dbUnavailable(t)) return;
  const results = await searchPlayersByName(viewer, "Player", 1);
  assert.ok(results.length <= 1);
  if (results.length) {
    const p = results[0];
    assert.equal(typeof p.id, "string");
    assert.equal(typeof p.displayName, "string");
    assert.ok(p.displayName.length > 0);
    assert.ok("firstName" in p);
    assert.ok("city" in p);
    assert.ok(Array.isArray(p.sports));
    assert.ok("reliabilityScore" in p);
    assert.ok("respectScore" in p);
    assert.ok("matchesPlayed" in p);
    assert.ok("distance" in p);
    assert.ok("sharedSports" in p);
  }
  const unique = await searchPlayersByName(viewer, "er");
  const ids = unique.map((p) => p.id);
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(ids.length <= 20);
});

test("accepted Play Call partner appears in Connections list", async (t) => {
  if (dbUnavailable(t)) return;
  await sql`DELETE FROM play_calls WHERE sender_id = ANY(${[viewer, unrelated]}::uuid[]) OR recipient_id = ANY(${[viewer, unrelated]}::uuid[])`;
  await sql`DELETE FROM player_connections WHERE user1_id = ANY(${[viewer, unrelated]}::uuid[]) OR user2_id = ANY(${[viewer, unrelated]}::uuid[])`;

  await sql`
    INSERT INTO play_calls (
      sender_id, recipient_id, sport_id, status, expires_at, accepted_at
    )
    VALUES (
      ${unrelated}::uuid,
      ${viewer}::uuid,
      ${badmintonSportId},
      'accepted',
      NOW() + INTERVAL '7 days',
      NOW()
    )
  `;

  const connections = await getUserConnections(viewer);
  const hit = connections.find((c) => c.partner.id === unrelated);
  assert.ok(hit, "accepted Play Call partner should appear in Connections");
  assert.equal(typeof hit.connectionId, "string");
  assert.ok(hit.partner.displayName);

  // Pending Play Calls must not appear.
  await sql`DELETE FROM play_calls WHERE sender_id = ANY(${[viewer, unrelated]}::uuid[]) OR recipient_id = ANY(${[viewer, unrelated]}::uuid[])`;
  await sql`
    INSERT INTO play_calls (
      sender_id, recipient_id, sport_id, status, expires_at
    )
    VALUES (
      ${unrelated}::uuid,
      ${viewer}::uuid,
      ${badmintonSportId},
      'pending',
      NOW() + INTERVAL '7 days'
    )
  `;
  const pendingOnly = await getUserConnections(viewer);
  assert.ok(!pendingOnly.some((c) => c.partner.id === unrelated));
  await sql`DELETE FROM play_calls WHERE sender_id = ANY(${[viewer, unrelated]}::uuid[]) OR recipient_id = ANY(${[viewer, unrelated]}::uuid[])`;
});
