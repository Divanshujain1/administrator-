import { sql } from "../config/db.js";
import { getOrCreateDmConversation } from "./chat.service.js";
import { getPublicProfile, getPublicProfilesForContexts } from "./profile.services.js";
import { isBlockedEitherDirection } from "./blocks.service.js";
import { notifyUser } from "../utils/notify.js";
import { updateActionStatusByReference } from "./notifications.service.js";
import { RATING_FORMATS } from "../utils/competitiveRating.js";
import { runPlayCallSideEffectSafely } from "../utils/playCalls.effects.js";
import { isSelfPlayCall } from "../utils/playCalls.validation.js";
import { buildPlayCallProfileRequests, profileContextKey } from "../utils/playCallProfileRequests.js";

// 24 hours, locked decision (P11.2). No scheduler exists in this codebase
// (confirmed absent in the P11.1 audit — expireOldMatches has the exact
// same "documented but never wired to a cron" precedent) — expiration here
// is entirely LAZY: every read/write path below re-checks and, where it
// persists a transition, uses a guarded UPDATE (WHERE status = 'pending'
// AND expires_at <= NOW()) so a concurrent accept/decline can never race
// past an expiry that's already effectively happened.
const PLAY_CALL_TTL_MS = 24 * 60 * 60 * 1000;

const bestEffort = (operation, label) =>
  runPlayCallSideEffectSafely(operation, () =>
    console.error(`${label} failed; Play Call state remains committed.`),
  );

// ─── Small internal helpers ─────────────────────────────────────────────

const userHasSport = async (userId, sportId) => {
  const rows = await sql`
    SELECT 1 FROM user_sports WHERE user_id = ${userId} AND sport_id = ${sportId} LIMIT 1
  `;
  return rows.length > 0;
};

const sportExists = async (sportId) => {
  const rows = await sql`SELECT name FROM sports WHERE id = ${sportId} LIMIT 1`;
  return rows[0]?.name ?? null;
};

const userExists = async (userId) => {
  const rows = await sql`SELECT 1 FROM users WHERE id = ${userId} LIMIT 1`;
  return rows.length > 0;
};

/**
 * "Completed enough profile for normal app usage" — no dedicated
 * onboarding-gate concept exists anywhere else in this backend (confirmed
 * in the P11.1 audit: no route gates on users.onboarding_step today), so
 * this reuses the exact same signal Discover's own player-listing query
 * already treats as "onboarded enough to appear" (p.first_name IS NOT
 * NULL, discover.service.js) rather than inventing a new gate.
 */
const senderProfileComplete = async (userId) => {
  const rows = await sql`
    SELECT 1 FROM profiles WHERE user_id = ${userId} AND first_name IS NOT NULL LIMIT 1
  `;
  return rows.length > 0;
};

/** Lazily resolves one row's expiry in memory (no write) — used to decide what to return from a read. */
const withLazyExpiry = (row) => {
  if (row.status === "pending" && new Date(row.expires_at).getTime() <= Date.now()) {
    return { ...row, status: "expired" };
  }
  return row;
};

/**
 * Lazily PERSISTS the expiry for one row if it's actually due — a guarded
 * UPDATE, safe to call redundantly / concurrently (affects 0 rows if
 * another request already flipped it, or if it was accepted/declined/
 * withdrawn in the meantime).
 */
const persistExpiryIfDue = async (id) => {
  await sql`
    UPDATE play_calls
    SET status = 'expired', updated_at = NOW()
    WHERE id = ${id} AND status = 'pending' AND expires_at <= NOW()
  `;
};

const persistListExpiriesIfDue = async (rows) => {
  const ids = rows
    .filter((row) => row.status === "expired" && row.expires_at)
    .map((row) => row.id);
  if (!ids.length) return;
  await sql`
    UPDATE play_calls
    SET status = 'expired', updated_at = NOW()
    WHERE id = ANY(${ids}::uuid[])
      AND status = 'pending'
      AND expires_at <= NOW()
  `;
};

const formatPlayCall = async (row, viewerId, publicProfileOverride = undefined) => {
  if (row.status === "accepted" && !row.conversation_id) {
    const conversationId = await getOrCreateDmConversation(row.sender_id, row.recipient_id);
    const [linked] = await sql`
      UPDATE play_calls
      SET conversation_id = ${conversationId}, updated_at = NOW()
      WHERE id = ${row.id} AND status = 'accepted' AND conversation_id IS NULL
      RETURNING conversation_id
    `;
    row = { ...row, conversation_id: linked?.conversation_id || conversationId };
  }
  const senderIsViewer = row.sender_id === viewerId;
  const otherUserId = senderIsViewer ? row.recipient_id : row.sender_id;
  const otherProfile = publicProfileOverride === undefined
    ? await getPublicProfile(otherUserId, { contextSportId: row.sport_id })
    : publicProfileOverride;

  return {
    id: row.id,
    direction: senderIsViewer ? "outgoing" : "incoming",
    sport: { id: row.sport_id, name: row.sport_name },
    format: row.format,
    contextNote: row.context_note,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    declinedAt: row.declined_at,
    withdrawnAt: row.withdrawn_at,
    conversationId: row.conversation_id,
    matchId: row.match_id,
    // "sender" on an incoming call, "recipient" on an outgoing one — named
    // by role, not by a fixed key, so the client never has to branch on
    // direction just to find "the other person."
    [senderIsViewer ? "recipient" : "sender"]: otherProfile,
  };
};

const formatPlayCallList = async (rows, viewerId) => {
  const requests = buildPlayCallProfileRequests(rows, viewerId);
  const profiles = await getPublicProfilesForContexts(requests);
  return Promise.all(rows.map((row) => {
    const otherUserId = row.sender_id === viewerId ? row.recipient_id : row.sender_id;
    return formatPlayCall(
      row,
      viewerId,
      profiles.get(profileContextKey(otherUserId, row.sport_id)) ?? null,
    );
  }));
};

// ─── Create ──────────────────────────────────────────────────────────────

/**
 * Create a Play Call with the supported retry rules. A pair advisory lock
 * serializes requests across sports and directions; resolved history remains
 * intact and only active conflicts block a new request.
 */
export const createPlayCall = async (senderId, recipientId, { sportId, format, contextNote }) => {
  if (isSelfPlayCall(senderId, recipientId)) throw new Error("SELF_PLAY_CALL");
  if (!Number.isSafeInteger(sportId) || sportId <= 0) throw new Error("SPORT_NOT_SELECTED");
  if (format && !RATING_FORMATS.includes(format)) throw new Error("INVALID_FORMAT");
  if (contextNote != null && (typeof contextNote !== "string" || contextNote.length > 280)) {
    throw new Error("INVALID_CONTEXT_NOTE");
  }

  const sportName = await sportExists(sportId);
  if (!sportName) throw new Error("SPORT_NOT_FOUND");

  if (!(await senderProfileComplete(senderId))) throw new Error("SENDER_PROFILE_INCOMPLETE");
  if (!(await userHasSport(senderId, sportId))) throw new Error("SPORT_NOT_SELECTED");
  if (!(await userExists(recipientId))) throw new Error("USER_NOT_FOUND");
  if (await isBlockedEitherDirection(senderId, recipientId)) throw new Error("USER_BLOCKED");

  const trimmedNote = contextNote?.trim() || null;

  try {
    // Serialize both directions and all sports. Expire stale pending rows
    // before checking conflicts because the partial unique index covers all
    // rows whose status remains pending.
    const [, , historyRows, createdRows] = await sql.transaction([
      sql`SELECT pg_advisory_xact_lock(hashtextextended(
        LEAST(${senderId}::uuid::text, ${recipientId}::uuid::text) || ':' ||
        GREATEST(${senderId}::uuid::text, ${recipientId}::uuid::text),
        0
      ))`,
      sql`UPDATE play_calls SET status = 'expired', updated_at = NOW()
        WHERE ((sender_id = ${senderId}::uuid AND recipient_id = ${recipientId}::uuid)
          OR (sender_id = ${recipientId}::uuid AND recipient_id = ${senderId}::uuid))
          AND status = 'pending' AND expires_at <= NOW()`,
      sql`SELECT sender_id, recipient_id, sport_id, status
        FROM play_calls
        WHERE (sender_id = ${senderId}::uuid AND recipient_id = ${recipientId}::uuid)
           OR (sender_id = ${recipientId}::uuid AND recipient_id = ${senderId}::uuid)`,
      sql`
      INSERT INTO play_calls (sender_id, recipient_id, sport_id, format, context_note, expires_at)
      SELECT ${senderId}::uuid, ${recipientId}::uuid, ${sportId}, ${format ?? null},
             ${trimmedNote}, NOW() + (${PLAY_CALL_TTL_MS} * INTERVAL '1 millisecond')
      WHERE NOT EXISTS (
        SELECT 1 FROM play_calls
        WHERE (status = 'accepted' AND sport_id = ${sportId}
          AND ((sender_id = ${senderId}::uuid AND recipient_id = ${recipientId}::uuid)
            OR (sender_id = ${recipientId}::uuid AND recipient_id = ${senderId}::uuid)))
           OR (status = 'pending' AND expires_at > NOW()
             AND ((sender_id = ${recipientId}::uuid AND recipient_id = ${senderId}::uuid AND sport_id = ${sportId})
               OR (sender_id = ${senderId}::uuid AND recipient_id = ${recipientId}::uuid AND sport_id = ${sportId})))
      )
      RETURNING *
      `,
    ]);
    const created = createdRows[0];

    if (!created) {
      const hasAccepted = historyRows.some(
        (row) => row.status === "accepted" && Number(row.sport_id) === sportId,
      );
      const hasReversePending = historyRows.some((row) =>
        row.status === "pending" && row.sender_id === recipientId && row.recipient_id === senderId
          && Number(row.sport_id) === sportId,
      );
      if (hasAccepted) throw new Error("PLAY_CALL_ALREADY_ACCEPTED");
      if (hasReversePending) throw new Error("PLAY_CALL_REVERSE_PENDING");
      throw new Error("PLAY_CALL_ALREADY_PENDING");
    }
    const row = created;

    await bestEffort(() => notifyUser(recipientId, {
      type: "play_call_received",
      title: "New Play Call",
      message: `Someone wants to play ${sportName} with you.`,
      actionStatus: "pending",
      referenceId: row.id,
      referenceType: "play_call",
      actorId: senderId,
    }), "Play Call received notification");

    return formatPlayCall({ ...row, sport_name: sportName }, senderId);
  } catch (err) {
    if (err.code === "23505") throw new Error("PLAY_CALL_ALREADY_PENDING", { cause: err });
    throw err;
  }
};

/**
 * Finalizes the recipient's explicit acceptance by creating/reusing one DM
 * and notifying the other participant. `newlyAcceptedRow` must already be
 * in `status = 'accepted'` and have its connection committed.
 */
const finalizeMutualAcceptance = async (newlyAcceptedRow, accepterActingAsId) => {
  const conversationId = await getOrCreateDmConversation(
    newlyAcceptedRow.sender_id,
    newlyAcceptedRow.recipient_id,
  );

  const updated = await sql`
    UPDATE play_calls SET conversation_id = ${conversationId}, updated_at = NOW()
    WHERE id = ${newlyAcceptedRow.id}
    RETURNING *
  `;

  // Defensive cleanup: if a SECOND reverse-direction pending row for the
  // same pair+sport somehow also exists (the narrow window described in
  // the final report's race-safety section), withdraw it now rather than
  // leaving a stale actionable duplicate — mutual acceptance already
  // happened via `newlyAcceptedRow`.
  await sql`
    UPDATE play_calls
    SET status = 'withdrawn', withdrawn_at = NOW(), updated_at = NOW()
    WHERE sender_id = ${newlyAcceptedRow.recipient_id} AND recipient_id = ${newlyAcceptedRow.sender_id}
      AND sport_id = ${newlyAcceptedRow.sport_id} AND status = 'pending' AND id <> ${newlyAcceptedRow.id}
  `;

  await bestEffort(() => notifyUser(
    accepterActingAsId === newlyAcceptedRow.sender_id
      ? newlyAcceptedRow.recipient_id
      : newlyAcceptedRow.sender_id,
    {
      type: "play_call_accepted",
      title: "Play Call accepted",
      message: "You're both in — start planning your game.",
      referenceId: newlyAcceptedRow.id,
      referenceType: "play_call",
      actorId: accepterActingAsId,
    },
  ), "Play Call accepted notification");

  return updated[0];
};

// ─── Reads ───────────────────────────────────────────────────────────────

export const listIncomingPlayCalls = async (userId) => {
  const rows = await sql`
    SELECT pc.*, s.name AS sport_name
    FROM play_calls pc
    JOIN sports s ON s.id = pc.sport_id
    WHERE pc.recipient_id = ${userId}
    ORDER BY pc.created_at DESC
  `;
  const withExpiry = rows.map(withLazyExpiry);
  await persistListExpiriesIfDue(withExpiry);
  return formatPlayCallList(withExpiry, userId);
};

export const listOutgoingPlayCalls = async (userId) => {
  const rows = await sql`
    SELECT pc.*, s.name AS sport_name
    FROM play_calls pc
    JOIN sports s ON s.id = pc.sport_id
    WHERE pc.sender_id = ${userId}
    ORDER BY pc.created_at DESC
  `;
  const withExpiry = rows.map(withLazyExpiry);
  await persistListExpiriesIfDue(withExpiry);
  return formatPlayCallList(withExpiry, userId);
};

/** Only the sender or recipient may fetch a single Play Call — never a generic "any authenticated user." */
export const getPlayCallById = async (id, userId) => {
  const rows = await sql`
    SELECT pc.*, s.name AS sport_name
    FROM play_calls pc
    JOIN sports s ON s.id = pc.sport_id
    WHERE pc.id = ${id}
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (row.sender_id !== userId && row.recipient_id !== userId)
    throw new Error("PLAY_CALL_NOT_ACCESSIBLE");

  const resolved = withLazyExpiry(row);
  if (resolved.status === "expired") await persistExpiryIfDue(row.id);
  return formatPlayCall(resolved, userId);
};

/**
 * Look up the Play Call (if any) that produced a given DM conversation —
 * Phase P11.6's "accepted Play Call context inside the DM" needs this
 * because conversations carry no playCallId of their own; play_calls is
 * the side that holds conversation_id, not the reverse. Read-only, reuses
 * the exact same "sender or recipient only" authorization as
 * getPlayCallById. Returns null (not an error) when no Play Call
 * conversation_id matches — most DMs were never a Play Call at all, that
 * is the ordinary case, not a failure one.
 */
export const getPlayCallByConversationId = async (conversationId, userId) => {
  const rows = await sql`
    SELECT pc.*, s.name AS sport_name
    FROM play_calls pc
    JOIN sports s ON s.id = pc.sport_id
    WHERE pc.conversation_id = ${conversationId}
      AND (pc.sender_id = ${userId} OR pc.recipient_id = ${userId})
    ORDER BY pc.created_at DESC
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;

  const resolved = withLazyExpiry(row);
  if (resolved.status === "expired") await persistExpiryIfDue(row.id);
  return formatPlayCall(resolved, userId);
};

// ─── Mutations ───────────────────────────────────────────────────────────

/**
 * Recipient accepts. The guarded UPDATE below is the sole correctness
 * primitive for every race in the final report's "Accept" scenarios (two
 * simultaneous accepts, accept-vs-withdraw, accept-vs-expiry-boundary):
 * exactly one concurrent caller can ever affect a row, every other caller
 * observes 0 rows affected and gets a precise error instead.
 */
export const acceptPlayCall = async (id, userId) => {
  const existingRows = await sql`SELECT * FROM play_calls WHERE id = ${id} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (existing.recipient_id !== userId) throw new Error("NOT_PLAY_CALL_RECIPIENT");

  if (await isBlockedEitherDirection(existing.sender_id, existing.recipient_id)) {
    throw new Error("USER_BLOCKED");
  }

  const updated = await sql`
    WITH pair_lock AS MATERIALIZED (
      SELECT pg_advisory_xact_lock(hashtextextended(
        LEAST(${existing.sender_id}::uuid::text, ${existing.recipient_id}::uuid::text) || ':' ||
        GREATEST(${existing.sender_id}::uuid::text, ${existing.recipient_id}::uuid::text),
        0
      ))
    ), accepted AS (
      UPDATE play_calls pc
      SET status = 'accepted', accepted_at = NOW(), updated_at = NOW()
      FROM pair_lock
      WHERE pc.id = ${id} AND pc.status = 'pending' AND pc.expires_at > NOW()
      RETURNING pc.*
    ),
    connected AS (
      INSERT INTO player_connections (user1_id, user2_id, initiator_id)
      SELECT LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id), sender_id
      FROM accepted
      ON CONFLICT (user1_id, user2_id) DO NOTHING
      RETURNING id
    )
    SELECT accepted.* FROM accepted
    CROSS JOIN (SELECT COUNT(*) FROM connected) connection_write
  `;

  if (updated.length === 0) {
    // Distinguish "was already resolved / raced" from "genuinely expired"
    // for a precise error, re-reading the current row.
    const currentRows =
      await sql`SELECT status, expires_at FROM play_calls WHERE id = ${id} LIMIT 1`;
    const current = currentRows[0];
    if (
      current &&
      current.status === "pending" &&
      new Date(current.expires_at).getTime() <= Date.now()
    ) {
      await persistExpiryIfDue(id);
      throw new Error("PLAY_CALL_EXPIRED");
    }
    throw new Error("PLAY_CALL_NOT_PENDING");
  }

  const resolved = await finalizeMutualAcceptance(updated[0], userId);
  await bestEffort(() => updateActionStatusByReference(id, "accepted"), "Play Call action update");

  const sportRows = await sql`SELECT name FROM sports WHERE id = ${resolved.sport_id} LIMIT 1`;
  return formatPlayCall({ ...resolved, sport_name: sportRows[0]?.name }, userId);
};

export const declinePlayCall = async (id, userId) => {
  const existingRows =
    await sql`SELECT sender_id, recipient_id, sport_id FROM play_calls WHERE id = ${id} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (existing.recipient_id !== userId) throw new Error("NOT_PLAY_CALL_RECIPIENT");

  const updated = await sql`
    UPDATE play_calls
    SET status = 'declined', declined_at = NOW(), updated_at = NOW()
    WHERE id = ${id} AND status = 'pending' AND expires_at > NOW()
    RETURNING *
  `;

  if (updated.length === 0) {
    const currentRows =
      await sql`SELECT status, expires_at FROM play_calls WHERE id = ${id} LIMIT 1`;
    const current = currentRows[0];
    if (
      current &&
      current.status === "pending" &&
      new Date(current.expires_at).getTime() <= Date.now()
    ) {
      await persistExpiryIfDue(id);
      throw new Error("PLAY_CALL_EXPIRED");
    }
    throw new Error("PLAY_CALL_NOT_PENDING");
  }

  // No rejection counter, no stats — a plain, non-judgmental notice only.
  await bestEffort(() => notifyUser(existing.sender_id, {
    type: "play_call_declined",
    title: "Play Call declined",
    message: "This Play Call wasn't accepted.",
    referenceId: id,
    referenceType: "play_call",
    actorId: userId,
  }), "Play Call declined notification");
  await bestEffort(() => updateActionStatusByReference(id, "declined"), "Play Call action update");

  const sportRows = await sql`SELECT name FROM sports WHERE id = ${existing.sport_id} LIMIT 1`;
  return formatPlayCall({ ...updated[0], sport_name: sportRows[0]?.name }, userId);
};

export const withdrawPlayCall = async (id, userId) => {
  const existingRows =
    await sql`SELECT sender_id, recipient_id, sport_id FROM play_calls WHERE id = ${id} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (existing.sender_id !== userId) throw new Error("NOT_PLAY_CALL_SENDER");

  const updated = await sql`
    UPDATE play_calls
    SET status = 'withdrawn', withdrawn_at = NOW(), updated_at = NOW()
    WHERE id = ${id} AND status = 'pending' AND expires_at > NOW()
    RETURNING *
  `;

  if (updated.length === 0) {
    const currentRows = await sql`SELECT status, expires_at FROM play_calls WHERE id = ${id} LIMIT 1`;
    const current = currentRows[0];
    if (current?.status === "pending" && new Date(current.expires_at).getTime() <= Date.now()) {
      await persistExpiryIfDue(id);
      throw new Error("PLAY_CALL_EXPIRED");
    }
    throw new Error("PLAY_CALL_NOT_PENDING");
  }

  // Withdrawal is intentionally silent to the recipient — same "no
  // negative public signal" principle the product spec applies to Skip
  // and Decline. Their notification's Accept/Decline buttons are simply
  // retired (action_status flips so the presenter stops rendering them);
  // no new notification is created telling them it was withdrawn.
  await bestEffort(() => updateActionStatusByReference(id, "withdrawn"), "Play Call action update");

  const sportRows = await sql`SELECT name FROM sports WHERE id = ${existing.sport_id} LIMIT 1`;
  return formatPlayCall({ ...updated[0], sport_name: sportRows[0]?.name }, userId);
};

/**
 * Link an accepted Play Call to a real match the caller just created
 * (Phase P11.7 — "Create Match" from the planning conversation). Purely
 * informational bookkeeping: never creates a match, never adds
 * participants, never touches attendance/MVP/Competitive Rating. The
 * match itself was already created through the existing, unmodified
 * createMatch flow before this is ever called.
 *
 * Authorization/validity, all enforced here (never trust the client):
 *   - caller must be the Play Call's sender or recipient
 *   - the Play Call must be 'accepted' (a pending/declined/expired/
 *     withdrawn call never had a planning conversation, so linking one to
 *     a match makes no sense)
 *   - caller must be the match's creator (proves they're the one who
 *     just went through Create Match, not an arbitrary participant)
 *   - the match must not be cancelled
 *   - idempotent: linking the SAME match again is a harmless no-op;
 *     linking a DIFFERENT match once one is already set is rejected
 *     outright — "linked match cannot be silently replaced" (locked
 *     product decision) — the caller would need a fresh Play Call for a
 *     second match.
 */
export const linkPlayCallToMatch = async (playCallId, userId, matchId) => {
  const playCallRows = await sql`
    SELECT id, sender_id, recipient_id, status, match_id, sport_id
    FROM play_calls WHERE id = ${playCallId} LIMIT 1
  `;
  const playCall = playCallRows[0];
  if (!playCall) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (playCall.sender_id !== userId && playCall.recipient_id !== userId) {
    throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  }
  if (playCall.status !== "accepted") throw new Error("PLAY_CALL_NOT_ACCEPTED");

  const matchRows =
    await sql`SELECT id, creator_id, status, sport_id FROM matches WHERE id = ${matchId} LIMIT 1`;
  const match = matchRows[0];
  if (!match) throw new Error("MATCH_NOT_FOUND");
  if (match.creator_id !== userId) throw new Error("NOT_MATCH_CREATOR");
  if (match.status === "cancelled") throw new Error("MATCH_CANCELLED");
  if (Number(match.sport_id) !== Number(playCall.sport_id)) throw new Error("MATCH_SPORT_MISMATCH");

  if (playCall.match_id && playCall.match_id !== matchId) {
    throw new Error("PLAY_CALL_ALREADY_LINKED");
  }

  const updated = await sql`
    UPDATE play_calls
    SET match_id = ${matchId}, updated_at = NOW()
    WHERE id = ${playCallId} AND (match_id IS NULL OR match_id = ${matchId})
    RETURNING *
  `;
  if (updated.length === 0) {
    // Lost a race against a concurrent link attempt for a different match.
    throw new Error("PLAY_CALL_ALREADY_LINKED");
  }

  const sportRows2 = await sql`SELECT name FROM sports WHERE id = ${playCall.sport_id} LIMIT 1`;
  return formatPlayCall({ ...updated[0], sport_name: sportRows2[0]?.name }, userId);
};
