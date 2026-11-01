// import { randomUUID } from "crypto";
// import { sql } from "../config/db.js";

// const MAX_PAGE = 50;

// const formatOffer = (row) => ({
//   id: row.id,
//   matchAId: row.match_a_id ?? row.matchAId ?? null,
//   matchBId: row.match_b_id ?? row.matchBId ?? null,
//   state: row.state,
//   expiresAt: row.expires_at ?? row.expiresAt ?? null,
//   canonicalMatchId: row.canonical_match_id ?? row.canonicalMatchId ?? null,
// });

// const eligibilitySql = (sourceId, viewerId) => sql`
//   SELECT m.id, m.creator_id, m.sport_id, m.status, m.merged_into_match_id, s.name AS sport_name, m.title,
//          m.match_date, m.start_time, m.end_time, m.time_flexible,
//          m.max_players, m.current_players, m.skill_level, m.deposit_amount,
//          m.venue_id, m.location_text, m.latitude, m.longitude, m.visibility,
//          v.name AS venue_name, v.city AS venue_city,
//          p.reliability_score AS organizer_reliability,
//          COALESCE(parts.player_count, 1)::int AS player_count
//   FROM matches m
//   JOIN sports s ON s.id = m.sport_id
//   LEFT JOIN venues v ON v.id = m.venue_id AND v.deleted_at IS NULL
//   LEFT JOIN profiles p ON p.user_id = m.creator_id
//   LEFT JOIN LATERAL (
//     SELECT COUNT(DISTINCT user_id)::int AS player_count
//     FROM (
//       SELECT m2.creator_id AS user_id FROM matches m2 WHERE m2.id = m.id
//       UNION
//       SELECT jr.requester_id FROM match_join_requests jr
//       WHERE jr.match_id = m.id AND jr.status = 'accepted'
//     ) accepted_players
//   ) parts ON TRUE
//   WHERE m.id = ${sourceId}::uuid AND m.creator_id = ${viewerId}::uuid
//   LIMIT 1
// `;

// const toSummary = (r) => ({
//   id: r.id,
//   title: r.title,
//   sportId: r.sport_id,
//   sportName: r.sport_name,
//   startDate: r.match_date,
//   startTime: r.start_time,
//   timeFlexible: r.time_flexible,
//   venue: r.venue_id ? { id: r.venue_id, name: r.venue_name, city: r.venue_city } : null,
//   locationText: r.location_text,
//   playerCount: r.player_count,
//   capacity: r.max_players,
//   remainingSlots: Math.max(0, r.max_players - r.player_count),
//   skillLevel: r.skill_level,
//   organizerReliability: r.organizer_reliability,
//   depositAmount: Number(r.deposit_amount ?? 0),
// });

// const paginate = ({ page = 1, limit = 20 } = {}) => ({
//   page: Math.max(1, Number.parseInt(page, 10) || 1),
//   limit: Math.min(MAX_PAGE, Math.max(1, Number.parseInt(limit, 10) || 20)),
// });

// export const listCandidates = async (userId, matchId, options = {}) => {
//     await expireOffers();
//   const ownRows = await eligibilitySql(matchId, userId);
//   if (!ownRows.length) throw new Error("MATCH_NOT_FOUND_OR_FORBIDDEN");
//   const own = ownRows[0];
//   const reserved =
//     await sql`SELECT 1 FROM match_merge_reservations WHERE match_id = ${matchId}::uuid LIMIT 1`;
//   if (reserved.length) throw new Error("MATCH_NOT_ELIGIBLE");
//   if (
//     own.visibility !== "public" ||
//     own.status !== "open" ||
//     own.merged_into_match_id ||
//     own.time_flexible ||
//     own.current_players >= own.max_players ||
//     own.player_count >= own.max_players
//   )
//     throw new Error("MATCH_NOT_ELIGIBLE");

//   const { page, limit } = paginate(options);
//   const rows = await sql`
//     WITH base AS (
//       SELECT m.id, m.creator_id, m.sport_id, m.status, m.merged_into_match_id, s.name AS sport_name, m.title,
//              m.match_date, m.start_time, m.time_flexible, m.max_players,
//              m.current_players, m.creator_id, m.skill_level, m.deposit_amount, m.venue_id,
//              m.location_text, m.latitude, m.longitude, m.visibility,
//              v.name AS venue_name, v.city AS venue_city,
//              p.reliability_score AS organizer_reliability,
//              (
//                SELECT COUNT(DISTINCT user_id)::int FROM (
//                  SELECT x.creator_id AS user_id FROM matches x WHERE x.id = m.id
//                  UNION
//                  SELECT jr.requester_id FROM match_join_requests jr
//                    WHERE jr.match_id = m.id AND jr.status = 'accepted'
//                ) ppl
//              ) AS player_count,
//              abs(extract(epoch FROM (
//                (m.match_date + m.start_time) - (${own.match_date}::date + ${own.start_time}::time)
//              )) / 60) AS time_difference_minutes,
//              (
//                (m.match_date + m.start_time) AT TIME ZONE 'Asia/Kolkata'
//              ) AS scheduled_at,
//              (
//                (${own.match_date}::date + ${own.start_time}::time) AT TIME ZONE 'Asia/Kolkata'
//              ) AS source_scheduled_at
//       FROM matches m
//       JOIN sports s ON s.id = m.sport_id
//       LEFT JOIN venues v ON v.id = m.venue_id AND v.deleted_at IS NULL
//       LEFT JOIN profiles p ON p.user_id = m.creator_id
//       WHERE m.id <> ${matchId}::uuid
//         AND m.creator_id <> ${own.creator_id}::uuid
//         AND m.sport_id = ${own.sport_id}
//         AND m.visibility = 'public'
//         AND m.status = 'open'
//         AND m.time_flexible = FALSE
//         AND m.merged_into_match_id IS NULL

//     ), eligible AS (
//       SELECT b.* FROM base b
//       WHERE b.time_difference_minutes <= 60
//         AND b.player_count < b.max_players
//         AND b.current_players < b.max_players
//         AND LEAST(b.scheduled_at, b.source_scheduled_at) >= NOW() + INTERVAL '60 minutes'
//         AND (
//           (${own.venue_id}::integer IS NOT NULL AND b.venue_id = ${own.venue_id}::integer AND ${own.venue_name} IS NOT NULL AND b.venue_name IS NOT NULL
//             AND EXISTS (SELECT 1 FROM venue_sports vs WHERE vs.venue_id = ${own.venue_id}::integer AND vs.sport_id = ${own.sport_id}))
//           OR (
//             ${own.latitude}::double precision BETWEEN -90 AND 90
//             AND ${own.longitude}::double precision BETWEEN -180 AND 180
//             AND b.latitude BETWEEN -90 AND 90 AND b.longitude BETWEEN -180 AND 180
//             AND 6371 * 2 * asin(sqrt(
//               power(sin(radians(b.latitude - ${own.latitude}) / 2), 2) +
//               cos(radians(${own.latitude})) * cos(radians(b.latitude)) *
//               power(sin(radians(b.longitude - ${own.longitude}) / 2), 2)
//             )) <= 1
//           )
//         )
//         AND NOT EXISTS (
//           SELECT 1 FROM match_merge_reservations r WHERE r.match_id = b.id
//         )
//     )
//     SELECT *, count(*) OVER()::int AS total
//     FROM eligible
//     ORDER BY scheduled_at ASC, id ASC
//     LIMIT ${limit} OFFSET ${(page - 1) * limit}
//   `;
//   const total = rows[0]?.total ?? 0;
//   const participantIds = [matchId, ...rows.map((r) => r.id)];
//   const participantRows = await sql`
//     SELECT match_id, user_id FROM (
//       SELECT id AS match_id, creator_id AS user_id FROM matches WHERE id = ANY(${participantIds}::uuid[])
//       UNION
//       SELECT match_id, requester_id AS user_id FROM match_join_requests
//       WHERE match_id = ANY(${participantIds}::uuid[]) AND status = 'accepted'
//     ) participants
//   `;
//   const participantSets = new Map();
//   for (const participant of participantRows) {
//     if (!participantSets.has(participant.match_id))
//       participantSets.set(participant.match_id, new Set());
//     participantSets.get(participant.match_id).add(participant.user_id);
//   }
//   const sourceParticipants = participantSets.get(matchId) ?? new Set();
//   const combinedCounts = new Map(
//     rows.map((r) => [
//       r.id,
//       new Set([...sourceParticipants, ...(participantSets.get(r.id) ?? [])]).size,
//     ]),
//   );
//   return {
//     sourceMatch: toSummary(own),
//     candidates: rows.map((r) => ({
//       ...toSummary(r),
//       timeDifferenceMinutes: r.time_difference_minutes,
//       skillGap: Math.abs(
//         ["beginner", "intermediate", "advanced"].indexOf(own.skill_level) -
//           ["beginner", "intermediate", "advanced"].indexOf(r.skill_level),
//       ),
//       combinedPlayerCount: combinedCounts.get(r.id) ?? 0,
//       combinedCapacity:
//         (combinedCounts.get(r.id) ?? 0) +
//         Math.max(0, own.max_players - own.player_count) +
//         Math.max(0, r.max_players - r.player_count),
//       combinedRemainingSlots:
//         Math.max(0, own.max_players - own.player_count) +
//         Math.max(0, r.max_players - r.player_count),
//       depositTermsDiffer: Number(own.deposit_amount ?? 0) !== Number(r.deposit_amount ?? 0),
//     })),
//     pagination: { page, limit, total, hasMore: page * limit < total },
//   };
// };

// export const createOffer = async ({ userId, matchId, counterpartMatchId, idempotencyKey }) => {
//   matchId = String(matchId).toLowerCase();
//   counterpartMatchId = String(counterpartMatchId).toLowerCase();
//   if (!idempotencyKey || typeof idempotencyKey !== "string" || idempotencyKey.length > 100)
//     throw new Error("INVALID_IDEMPOTENCY_KEY");
//   if (matchId === counterpartMatchId) throw new Error("MATCH_NOT_ELIGIBLE");
//   await expireOffers();

//   const aId = matchId < counterpartMatchId ? matchId : counterpartMatchId;
//   const bId = matchId < counterpartMatchId ? counterpartMatchId : matchId;
//   const offerId = randomUUID();
//   const replay =
//     await sql`SELECT id, state, expires_at, match_a_id, match_b_id FROM match_merge_offers WHERE initiator_id = ${userId}::uuid AND idempotency_key = ${idempotencyKey} LIMIT 1`;
//   if (replay.length) {
//     if (replay[0].match_a_id !== aId || replay[0].match_b_id !== bId)
//       throw new Error("IDEMPOTENCY_KEY_REUSED");
//     return formatOffer(replay[0]);
//   }

//   const rows = await sql`
//     WITH locked AS MATERIALIZED (
//       SELECT m.* FROM matches m
//       WHERE m.id IN (${aId}::uuid, ${bId}::uuid)
//       ORDER BY m.id FOR UPDATE
//     ), checked AS MATERIALIZED (
//       SELECT a.*, b.id AS b_id, b.creator_id AS b_creator_id,
//              b.sport_id AS b_sport_id, b.match_date AS b_date, b.start_time AS b_start,
//              b.max_players AS b_max, b.current_players AS b_current,
//              b.visibility AS b_visibility, b.status AS b_status, b.venue_id AS b_venue_id,
//              b.latitude AS b_lat, b.longitude AS b_lng,
//              b.deposit_amount AS b_deposit, b.merged_into_match_id AS b_merged
//       FROM locked a JOIN locked b ON b.id = ${bId}::uuid
//       WHERE a.id = ${aId}::uuid
//         AND (a.creator_id = ${userId}::uuid OR b.creator_id = ${userId}::uuid)
//         AND a.sport_id = b.sport_id
//         AND a.creator_id <> b.creator_id
//         AND EXISTS (SELECT 1 FROM locked source WHERE source.id = ${matchId}::uuid AND source.creator_id = ${userId}::uuid)
//         AND a.status = 'open' AND b.status = 'open'
//         AND a.time_flexible = FALSE AND b.time_flexible = FALSE
//         AND a.visibility = 'public' AND b.visibility = 'public'
//         AND a.merged_into_match_id IS NULL AND b.merged_into_match_id IS NULL
//         AND a.current_players < a.max_players AND b.current_players < b.max_players
//         AND (SELECT COUNT(*) FROM (SELECT a.creator_id AS uid UNION SELECT jr.requester_id FROM match_join_requests jr WHERE jr.match_id = a.id AND jr.status = 'accepted') pa) < a.max_players
//         AND (SELECT COUNT(*) FROM (SELECT b.creator_id AS uid UNION SELECT jr.requester_id FROM match_join_requests jr WHERE jr.match_id = b.id AND jr.status = 'accepted') pb) < b.max_players

//         AND abs(extract(epoch FROM ((a.match_date + a.start_time) - (b.match_date + b.start_time))) / 60) <= 60
//         AND LEAST(
//           (a.match_date + a.start_time) AT TIME ZONE 'Asia/Kolkata',
//           (b.match_date + b.start_time) AT TIME ZONE 'Asia/Kolkata'
//         ) >= NOW() + INTERVAL '60 minutes'
//         AND (
//           (a.venue_id IS NOT NULL AND a.venue_id = b.venue_id AND EXISTS (SELECT 1 FROM venues v JOIN venue_sports vs ON vs.venue_id = v.id WHERE v.id = a.venue_id AND v.deleted_at IS NULL AND vs.sport_id = a.sport_id))
//           OR (
//             a.latitude BETWEEN -90 AND 90 AND a.longitude BETWEEN -180 AND 180
//             AND b.latitude BETWEEN -90 AND 90 AND b.longitude BETWEEN -180 AND 180
//             AND 6371 * 2 * asin(sqrt(
//               power(sin(radians(b.latitude - a.latitude) / 2), 2) +
//               cos(radians(a.latitude)) * cos(radians(b.latitude)) *
//               power(sin(radians(b.longitude - a.longitude) / 2), 2)
//             )) <= 1
//           )
//         )
//         AND NOT EXISTS (
//           SELECT 1 FROM match_merge_reservations r WHERE r.match_id IN (a.id, b.id)
//         )
//     ), offer AS (
//       INSERT INTO match_merge_offers
//         (id, match_a_id, match_b_id, initiator_id, idempotency_key, expires_at)
//       SELECT ${offerId}::uuid, ${aId}::uuid, ${bId}::uuid, ${userId}::uuid,
//              ${idempotencyKey}, NOW() + INTERVAL '60 minutes'
//       FROM checked
//       ON CONFLICT (initiator_id, idempotency_key) DO NOTHING
//       RETURNING *
//     ), decisions AS (
//       INSERT INTO match_merge_offer_decisions (offer_id, match_id, organizer_id)
//       SELECT o.id, x.match_id, x.organizer_id FROM offer o
//       CROSS JOIN LATERAL (VALUES
//         (o.match_a_id, (SELECT creator_id FROM locked WHERE id = o.match_a_id)),
//         (o.match_b_id, (SELECT creator_id FROM locked WHERE id = o.match_b_id))
//       ) x(match_id, organizer_id)
//       RETURNING offer_id, organizer_id
//     ), reservations AS (
//       INSERT INTO match_merge_reservations(match_id, offer_id)
//       SELECT matches.match_id, o.id FROM offer o CROSS JOIN LATERAL unnest(ARRAY[o.match_a_id, o.match_b_id]) AS matches(match_id)
//       RETURNING offer_id
//     ), event AS (
//       INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
//       SELECT id, 'offer_created', ${userId}::uuid FROM offer
//     ), outbox AS (
//       INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type, actor_id)
//       SELECT 'match-merge:' || o.id::text || ':created:' || d.organizer_id::text,
//              d.organizer_id, 'match_merge_offer', 'Match merge offer',
//              'A match organiser sent you a merge offer.', o.id, 'match_merge_offer', ${userId}::uuid
//       FROM offer o JOIN decisions d ON d.offer_id = o.id
//       WHERE d.organizer_id <> ${userId}::uuid
//       ON CONFLICT (event_key) DO NOTHING
//     )
//     SELECT id, match_a_id, match_b_id, state, expires_at FROM offer
//   `;
//   if (!rows.length) {
//     const existing = await sql`
//       SELECT id, state, expires_at, match_a_id, match_b_id FROM match_merge_offers
//       WHERE initiator_id = ${userId}::uuid AND idempotency_key = ${idempotencyKey}
//       LIMIT 1
//     `;
//     if (existing.length) {
//       if (existing[0].match_a_id !== aId || existing[0].match_b_id !== bId) {
//         throw new Error("IDEMPOTENCY_KEY_REUSED");
//       }
//       return formatOffer(existing[0]);
//     }
//     throw new Error("MATCH_NOT_ELIGIBLE_OR_RESERVED");
//   }
//   return formatOffer(rows[0]);
// };

// export const listOffers = async (userId, { matchId = null, state = null, page, limit } = {}) => {
//   await expireOffers();
//   const p = paginate({ page, limit });
//   const rows = await sql`
//     SELECT o.*, ma.title AS title_a, ma.match_date AS date_a, ma.start_time AS time_a,
//            mb.title AS title_b, mb.match_date AS date_b, mb.start_time AS time_b,
//            json_agg(json_build_object('matchId', d.match_id, 'organizerId', d.organizer_id,
//                      'decision', d.decision, 'decidedAt', d.decided_at)
//                     ORDER BY d.match_id) AS decisions,
//            count(*) OVER()::int AS total
//     FROM match_merge_offers o
//     JOIN matches ma ON ma.id = o.match_a_id
//     JOIN matches mb ON mb.id = o.match_b_id
//     JOIN match_merge_offer_decisions d ON d.offer_id = o.id
//     WHERE EXISTS (SELECT 1 FROM match_merge_offer_decisions own
//                   WHERE own.offer_id = o.id AND own.organizer_id = ${userId}::uuid)
//       AND (${matchId}::uuid IS NULL OR o.match_a_id = ${matchId}::uuid OR o.match_b_id = ${matchId}::uuid)
//       AND (${state}::text IS NULL OR o.state = ${state})
//     GROUP BY o.id, ma.title, ma.match_date, ma.start_time, mb.title, mb.match_date, mb.start_time
//     ORDER BY o.created_at DESC
//     LIMIT ${p.limit} OFFSET ${(p.page - 1) * p.limit}
//   `;
//   return {
//     offers: rows.map((r) => ({
//       id: r.id,
//       state: r.state,
//       expiresAt: r.expires_at,
//       canonicalMatchId: r.canonical_match_id,
//       matches: [
//         { id: r.match_a_id, title: r.title_a, startDate: r.date_a, startTime: r.time_a },
//         { id: r.match_b_id, title: r.title_b, startDate: r.date_b, startTime: r.time_b },
//       ],
//       decisions: r.decisions,
//     })),
//     pagination: {
//       ...p,
//       total: rows[0]?.total ?? 0,
//       hasMore: p.page * p.limit < (rows[0]?.total ?? 0),
//     },
//   };
// };

// export const getOffer = async (userId, offerId) => {
//   await expireOffers();
//   const rows = await sql`
//     SELECT o.id, o.state, o.expires_at, o.canonical_match_id,
//       json_agg(json_build_object('matchId', d.match_id, 'organizerId', d.organizer_id,
//         'decision', d.decision, 'decidedAt', d.decided_at) ORDER BY d.match_id) AS decisions
//     FROM match_merge_offers o
//     JOIN match_merge_offer_decisions d ON d.offer_id = o.id
//     WHERE o.id = ${offerId}::uuid
//       AND EXISTS (SELECT 1 FROM match_merge_offer_decisions own
//         WHERE own.offer_id = o.id AND own.organizer_id = ${userId}::uuid)
//     GROUP BY o.id
//   `;
//   if (!rows[0]) return null;
//   return {
//     id: rows[0].id,
//     state: rows[0].state,
//     expiresAt: rows[0].expires_at,
//     canonicalMatchId: rows[0].canonical_match_id,
//     decisions: rows[0].decisions.map((decision) => ({
//       matchId: decision.matchId,
//       organizerId: decision.organizerId,
//       decision: decision.decision,
//       decidedAt: decision.decidedAt,
//     })),
//   };
// };
// export const expireOffers = async () => {
//   await sql`
//     WITH expired AS (
//       UPDATE match_merge_offers
//       SET state = 'expired', updated_at = NOW()
//       WHERE state IN ('pending', 'accepted_by_one') AND expires_at <= NOW()
//       RETURNING id
//     ), event AS (
//       INSERT INTO match_merge_offer_events(offer_id, event_type)
//       SELECT id, 'offer_expired' FROM expired
//     ), notices AS (
//       INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type)
//       SELECT 'match-merge:' || e.id::text || ':expired:' || d.organizer_id::text,
//              d.organizer_id, 'match_merge_offer', 'Match merge offer expired',
//              'The match merge offer expired before both organisers accepted.',
//              e.id, 'match_merge_offer'
//       FROM expired e JOIN match_merge_offer_decisions d ON d.offer_id = e.id
//       ON CONFLICT (event_key) DO NOTHING
//     )
//     DELETE FROM match_merge_reservations r USING expired e WHERE r.offer_id = e.id
//   `;
// };

// export const cancelOffer = async (userId, offerId) => {
//   await expireOffers();
//   const rows = await sql`
//     WITH changed AS (
//       UPDATE match_merge_offers o
//       SET state = 'cancelled', updated_at = NOW()
//       WHERE o.id = ${offerId}::uuid AND o.initiator_id = ${userId}::uuid
//         AND o.state IN ('pending', 'accepted_by_one') AND o.expires_at > NOW()
//       RETURNING o.*
//     ), event AS (
//       INSERT INTO match_merge_offer_events(offer_id, event_type, actor_id)
//       SELECT id, 'offer_cancelled', ${userId}::uuid FROM changed
//     ), notices AS (
//       INSERT INTO notification_outbox(event_key, recipient_id, type, title, message, reference_id, reference_type, actor_id)
//       SELECT 'match-merge:' || c.id::text || ':cancelled:' || d.organizer_id::text,
//              d.organizer_id, 'match_merge_offer', 'Match merge offer cancelled',
//              'A match merge offer was cancelled.', c.id, 'match_merge_offer', ${userId}::uuid
//       FROM changed c JOIN match_merge_offer_decisions d ON d.offer_id = c.id
//       ON CONFLICT (event_key) DO NOTHING
//     ), released AS (
//       DELETE FROM match_merge_reservations r USING changed c WHERE r.offer_id = c.id
//     )
//     SELECT id, match_a_id, match_b_id, state, expires_at, canonical_match_id FROM changed
//   `;
//   if (!rows.length) throw new Error("OFFER_NOT_CANCELLABLE");
//   return formatOffer(rows[0]);
// };

// export const decideOffer = async (userId, offerId, action) => {
//   if (!["accept", "decline"].includes(action)) throw new Error("INVALID_ACTION");
//   const rows = await sql`
//     SELECT decide_match_merge_offer(
//       ${offerId}::uuid, ${userId}::uuid, ${action}
//     ) AS result
//   `;
//   return rows[0]?.result ?? null;
// };


import { randomUUID } from "crypto";
import { sql } from "../config/db.js";

const MAX_PAGE = 50;

const formatOffer = (row) => ({
  id: row.id,
  matchAId: row.match_a_id ?? row.matchAId ?? null,
  matchBId: row.match_b_id ?? row.matchBId ?? null,
  state: row.state,
  expiresAt: row.expires_at ?? row.expiresAt ?? null,
  canonicalMatchId: row.canonical_match_id ?? row.canonicalMatchId ?? null,
});

const eligibilitySql = (sourceId, viewerId) => sql`
  SELECT
    m.id,
    m.creator_id,
    m.sport_id,
    m.status,
    m.merged_into_match_id,
    s.name AS sport_name,
    m.title,
    m.match_date,
    m.start_time,
    m.end_time,
    m.time_flexible,
    m.max_players,
    m.current_players,
    m.skill_level,
    m.deposit_amount,
    m.venue_id,
    m.location_text,
    m.latitude,
    m.longitude,
    m.visibility,
    COALESCE(
      NULLIF(BTRIM(m.city), ''),
      NULLIF(BTRIM(v.city), '')
    ) AS city,
    v.name AS venue_name,
    v.city AS venue_city,
    p.reliability_score AS organizer_reliability,
    COALESCE(parts.player_count, 1)::int AS player_count
  FROM matches m
  JOIN sports s ON s.id = m.sport_id
  LEFT JOIN venues v
    ON v.id = m.venue_id
   AND v.deleted_at IS NULL
  LEFT JOIN profiles p ON p.user_id = m.creator_id
  LEFT JOIN LATERAL (
    SELECT COUNT(DISTINCT user_id)::int AS player_count
    FROM (
      SELECT m2.creator_id AS user_id
      FROM matches m2
      WHERE m2.id = m.id

      UNION

      SELECT jr.requester_id AS user_id
      FROM match_join_requests jr
      WHERE jr.match_id = m.id
        AND jr.status = 'accepted'
    ) accepted_players
  ) parts ON TRUE
  WHERE m.id = ${sourceId}::uuid
    AND m.creator_id = ${viewerId}::uuid
  LIMIT 1
`;

const toSummary = (r) => ({
  id: r.id,
  title: r.title,
  sportId: r.sport_id,
  sportName: r.sport_name,
  startDate: r.match_date,
  startTime: r.start_time,
  timeFlexible: r.time_flexible,
  city: r.city ?? r.venue_city ?? null,
  venue: r.venue_id
    ? {
        id: r.venue_id,
        name: r.venue_name,
        city: r.venue_city,
      }
    : null,
  locationText: r.location_text,
  playerCount: Number(r.player_count ?? 0),
  capacity: Number(r.max_players ?? 0),
  remainingSlots: Math.max(
    0,
    Number(r.max_players ?? 0) - Number(r.player_count ?? 0),
  ),
  skillLevel: r.skill_level,
  organizerReliability: r.organizer_reliability,
  depositAmount: Number(r.deposit_amount ?? 0),
});

const paginate = ({ page = 1, limit = 20 } = {}) => ({
  page: Math.max(1, Number.parseInt(page, 10) || 1),
  limit: Math.min(
    MAX_PAGE,
    Math.max(1, Number.parseInt(limit, 10) || 20),
  ),
});

const hasAvailableCapacity = (match) =>
  Number(match.player_count ?? 0) < Number(match.max_players ?? 0) &&
  Number(match.current_players ?? 0) < Number(match.max_players ?? 0);

const hasCity = (city) =>
  typeof city === "string" && city.trim().length > 0;

export const listCandidates = async (userId, matchId, options = {}) => {
  const ownRows = await eligibilitySql(matchId, userId);

  if (!ownRows.length) {
    throw new Error("MATCH_NOT_FOUND_OR_FORBIDDEN");
  }

  const own = ownRows[0];

  const reserved = await sql`
    SELECT 1
    FROM match_merge_reservations
    WHERE match_id = ${matchId}::uuid
    LIMIT 1
  `;

  if (
    reserved.length ||
    own.visibility !== "public" ||
    own.status !== "open" ||
    own.merged_into_match_id ||
    own.time_flexible ||
    !hasAvailableCapacity(own) ||
    !hasCity(own.city)
  ) {
    throw new Error("MATCH_NOT_ELIGIBLE");
  }

  const { page, limit } = paginate(options);

  const rows = await sql`
    WITH base AS (
      SELECT
        m.id,
        m.creator_id,
        m.sport_id,
        m.status,
        m.merged_into_match_id,
        s.name AS sport_name,
        m.title,
        m.match_date,
        m.start_time,
        m.time_flexible,
        m.max_players,
        m.current_players,
        m.skill_level,
        m.deposit_amount,
        m.venue_id,
        m.location_text,
        m.latitude,
        m.longitude,
        m.visibility,
        COALESCE(
          NULLIF(BTRIM(m.city), ''),
          NULLIF(BTRIM(v.city), '')
        ) AS city,
        v.name AS venue_name,
        v.city AS venue_city,
        p.reliability_score AS organizer_reliability,

        (
          SELECT COUNT(DISTINCT user_id)::int
          FROM (
            SELECT x.creator_id AS user_id
            FROM matches x
            WHERE x.id = m.id

            UNION

            SELECT jr.requester_id AS user_id
            FROM match_join_requests jr
            WHERE jr.match_id = m.id
              AND jr.status = 'accepted'
          ) ppl
        ) AS player_count,

        ABS(
          EXTRACT(
            EPOCH FROM (
              (m.match_date + m.start_time) -
              (${own.match_date}::date + ${own.start_time}::time)
            )
          ) / 60
        ) AS time_difference_minutes,

        (
          (m.match_date + m.start_time)
          AT TIME ZONE 'Asia/Kolkata'
        ) AS scheduled_at,

        (
          (${own.match_date}::date + ${own.start_time}::time)
          AT TIME ZONE 'Asia/Kolkata'
        ) AS source_scheduled_at

      FROM matches m
      JOIN sports s ON s.id = m.sport_id
      LEFT JOIN venues v
        ON v.id = m.venue_id
       AND v.deleted_at IS NULL
      LEFT JOIN profiles p ON p.user_id = m.creator_id

      WHERE m.id <> ${matchId}::uuid
        AND m.creator_id <> ${own.creator_id}::uuid
        AND m.sport_id = ${own.sport_id}
        AND m.match_date = ${own.match_date}::date
        AND m.visibility = 'public'
        AND m.status = 'open'
        AND m.time_flexible = FALSE
        AND m.merged_into_match_id IS NULL
    ),

    eligible AS (
      SELECT b.*
      FROM base b
      WHERE b.time_difference_minutes <= 60
        AND b.player_count < b.max_players
        AND b.current_players < b.max_players
        AND b.city IS NOT NULL
        AND LOWER(BTRIM(b.city)) = LOWER(BTRIM(${own.city}::text))

        AND LEAST(
          b.scheduled_at,
          b.source_scheduled_at
        ) >= NOW() + INTERVAL '60 minutes'

        AND NOT EXISTS (
          SELECT 1
          FROM match_merge_reservations r
          WHERE r.match_id = b.id
        )
    )

    SELECT
      *,
      COUNT(*) OVER()::int AS total
    FROM eligible
    ORDER BY scheduled_at ASC, id ASC
    LIMIT ${limit}
    OFFSET ${(page - 1) * limit}
  `;

  const total = rows[0]?.total ?? 0;

  const participantIds = [
    matchId,
    ...rows.map((row) => row.id),
  ];

  const participantRows = await sql`
    SELECT match_id, user_id
    FROM (
      SELECT id AS match_id, creator_id AS user_id
      FROM matches
      WHERE id = ANY(${participantIds}::uuid[])

      UNION

      SELECT match_id, requester_id AS user_id
      FROM match_join_requests
      WHERE match_id = ANY(${participantIds}::uuid[])
        AND status = 'accepted'
    ) participants
  `;

  const participantSets = new Map();

  for (const participant of participantRows) {
    if (!participantSets.has(participant.match_id)) {
      participantSets.set(participant.match_id, new Set());
    }

    participantSets.get(participant.match_id).add(participant.user_id);
  }

  const sourceParticipants =
    participantSets.get(matchId) ?? new Set();

  const combinedCounts = new Map(
    rows.map((row) => [
      row.id,
      new Set([
        ...sourceParticipants,
        ...(participantSets.get(row.id) ?? []),
      ]).size,
    ]),
  );

  const sourceRemaining = Math.max(
    0,
    Number(own.max_players) - Number(own.player_count),
  );

  return {
    sourceMatch: toSummary(own),

    candidates: rows.map((row) => {
      const combinedPlayerCount = combinedCounts.get(row.id) ?? 0;

      const candidateRemaining = Math.max(
        0,
        Number(row.max_players) - Number(row.player_count),
      );

      const sourceSkillIndex = [
        "beginner",
        "intermediate",
        "advanced",
      ].indexOf(own.skill_level);

      const candidateSkillIndex = [
        "beginner",
        "intermediate",
        "advanced",
      ].indexOf(row.skill_level);

      return {
        ...toSummary(row),

        timeDifferenceMinutes: Number(
          row.time_difference_minutes,
        ),

        skillGap:
          sourceSkillIndex < 0 || candidateSkillIndex < 0
            ? null
            : Math.abs(sourceSkillIndex - candidateSkillIndex),

        combinedPlayerCount,

        // Total maximum capacity of both matches.
        combinedCapacity:
          Number(own.max_players) + Number(row.max_players),

        combinedRemainingSlots:
          sourceRemaining + candidateRemaining,

        depositTermsDiffer:
          Number(own.deposit_amount ?? 0) !==
          Number(row.deposit_amount ?? 0),
      };
    }),

    pagination: {
      page,
      limit,
      total,
      hasMore: page * limit < total,
    },
  };
};

export const createOffer = async ({
  userId,
  matchId,
  counterpartMatchId,
  idempotencyKey,
}) => {
  matchId = String(matchId).toLowerCase();
  counterpartMatchId = String(counterpartMatchId).toLowerCase();

  if (
    !idempotencyKey ||
    typeof idempotencyKey !== "string" ||
    idempotencyKey.length > 100
  ) {
    throw new Error("INVALID_IDEMPOTENCY_KEY");
  }

  if (matchId === counterpartMatchId) {
    throw new Error("MATCH_NOT_ELIGIBLE");
  }

  await expireOffers();

  const aId =
    matchId < counterpartMatchId ? matchId : counterpartMatchId;

  const bId =
    matchId < counterpartMatchId ? counterpartMatchId : matchId;

  const offerId = randomUUID();

  const replay = await sql`
    SELECT id, state, expires_at, match_a_id, match_b_id
    FROM match_merge_offers
    WHERE initiator_id = ${userId}::uuid
      AND idempotency_key = ${idempotencyKey}
    LIMIT 1
  `;

  if (replay.length) {
    if (
      replay[0].match_a_id !== aId ||
      replay[0].match_b_id !== bId
    ) {
      throw new Error("IDEMPOTENCY_KEY_REUSED");
    }

    return formatOffer(replay[0]);
  }

  const rows = await sql`
    WITH locked AS MATERIALIZED (
      SELECT
        m.*,
        COALESCE(
          NULLIF(BTRIM(m.city), ''),
          NULLIF(BTRIM(v.city), '')
        ) AS normalized_city
      FROM matches m
      LEFT JOIN venues v
        ON v.id = m.venue_id
       AND v.deleted_at IS NULL
      WHERE m.id IN (${aId}::uuid, ${bId}::uuid)
      ORDER BY m.id
      FOR UPDATE OF m
    ),

    checked AS MATERIALIZED (
      SELECT
        a.*,
        b.id AS b_id,
        b.creator_id AS b_creator_id,
        b.sport_id AS b_sport_id,
        b.match_date AS b_date,
        b.start_time AS b_start,
        b.max_players AS b_max,
        b.current_players AS b_current,
        b.visibility AS b_visibility,
        b.status AS b_status,
        b.time_flexible AS b_time_flexible,
        b.normalized_city AS b_city,
        b.deposit_amount AS b_deposit,
        b.merged_into_match_id AS b_merged

      FROM locked a
      JOIN locked b ON b.id = ${bId}::uuid

      WHERE a.id = ${aId}::uuid

        AND (
          a.creator_id = ${userId}::uuid
          OR b.creator_id = ${userId}::uuid
        )

        AND EXISTS (
          SELECT 1
          FROM locked source
          WHERE source.id = ${matchId}::uuid
            AND source.creator_id = ${userId}::uuid
        )

        AND a.sport_id = b.sport_id
        AND a.creator_id <> b.creator_id
        AND a.match_date = b.match_date

        AND a.normalized_city IS NOT NULL
        AND b.normalized_city IS NOT NULL
        AND LOWER(BTRIM(a.normalized_city)) =
            LOWER(BTRIM(b.normalized_city))

        AND a.status = 'open'
        AND b.status = 'open'
        AND a.time_flexible = FALSE
        AND b.time_flexible = FALSE
        AND a.visibility = 'public'
        AND b.visibility = 'public'
        AND a.merged_into_match_id IS NULL
        AND b.merged_into_match_id IS NULL

        AND a.current_players < a.max_players
        AND b.current_players < b.max_players

        AND (
          SELECT COUNT(*)
          FROM (
            SELECT a.creator_id AS uid

            UNION

            SELECT jr.requester_id AS uid
            FROM match_join_requests jr
            WHERE jr.match_id = a.id
              AND jr.status = 'accepted'
          ) pa
        ) < a.max_players

        AND (
          SELECT COUNT(*)
          FROM (
            SELECT b.creator_id AS uid

            UNION

            SELECT jr.requester_id AS uid
            FROM match_join_requests jr
            WHERE jr.match_id = b.id
              AND jr.status = 'accepted'
          ) pb
        ) < b.max_players

        AND ABS(
          EXTRACT(
            EPOCH FROM (
              (a.match_date + a.start_time) -
              (b.match_date + b.start_time)
            )
          ) / 60
        ) <= 60

        AND LEAST(
          (a.match_date + a.start_time)
            AT TIME ZONE 'Asia/Kolkata',
          (b.match_date + b.start_time)
            AT TIME ZONE 'Asia/Kolkata'
        ) >= NOW() + INTERVAL '60 minutes'

        AND NOT EXISTS (
          SELECT 1
          FROM match_merge_reservations r
          WHERE r.match_id IN (a.id, b.id)
        )
    ),

    offer AS (
      INSERT INTO match_merge_offers (
        id,
        match_a_id,
        match_b_id,
        initiator_id,
        idempotency_key,
        expires_at
      )
      SELECT
        ${offerId}::uuid,
        ${aId}::uuid,
        ${bId}::uuid,
        ${userId}::uuid,
        ${idempotencyKey},
NOW() + INTERVAL '60 minutes'
      FROM checked
      ON CONFLICT (initiator_id, idempotency_key)
      DO NOTHING
      RETURNING *
    ),

    decisions AS (
      INSERT INTO match_merge_offer_decisions (
        offer_id,
        match_id,
        organizer_id
      )
      SELECT
        o.id,
        x.match_id,
        x.organizer_id
      FROM offer o
      CROSS JOIN LATERAL (
        VALUES
          (
            o.match_a_id,
            (
              SELECT creator_id
              FROM locked
              WHERE id = o.match_a_id
            )
          ),
          (
            o.match_b_id,
            (
              SELECT creator_id
              FROM locked
              WHERE id = o.match_b_id
            )
          )
      ) x(match_id, organizer_id)
      RETURNING offer_id, organizer_id
    ),

    reservations AS (
      INSERT INTO match_merge_reservations (match_id, offer_id)
      SELECT matches.match_id, o.id
      FROM offer o
      CROSS JOIN LATERAL
        unnest(ARRAY[o.match_a_id, o.match_b_id])
        AS matches(match_id)
      RETURNING offer_id
    ),

    event AS (
      INSERT INTO match_merge_offer_events (
        offer_id,
        event_type,
        actor_id
      )
      SELECT id, 'offer_created', ${userId}::uuid
      FROM offer
    ),

    outbox AS (
      INSERT INTO notification_outbox (
        event_key,
        recipient_id,
        type,
        title,
        message,
        reference_id,
        reference_type,
        actor_id
      )
      SELECT
        'match-merge:' || o.id::text ||
          ':created:' || d.organizer_id::text,
        d.organizer_id,
        'match_merge_offer',
        'Match merge offer',
        'A match organiser sent you a merge offer.',
        o.id,
        'match_merge_offer',
        ${userId}::uuid
      FROM offer o
      JOIN decisions d ON d.offer_id = o.id
      WHERE d.organizer_id <> ${userId}::uuid
      ON CONFLICT (event_key) DO NOTHING
    )

    SELECT id, match_a_id, match_b_id, state, expires_at
    FROM offer
  `;

  if (!rows.length) {
    const existing = await sql`
      SELECT id, state, expires_at, match_a_id, match_b_id
      FROM match_merge_offers
      WHERE initiator_id = ${userId}::uuid
        AND idempotency_key = ${idempotencyKey}
      LIMIT 1
    `;

    if (existing.length) {
      if (
        existing[0].match_a_id !== aId ||
        existing[0].match_b_id !== bId
      ) {
        throw new Error("IDEMPOTENCY_KEY_REUSED");
      }

      return formatOffer(existing[0]);
    }

    throw new Error("MATCH_NOT_ELIGIBLE_OR_RESERVED");
  }

  return formatOffer(rows[0]);
};

export const listOffers = async (
  userId,
  { matchId = null, state = null, page, limit } = {},
) => {
  await expireOffers();

  const p = paginate({ page, limit });

  const rows = await sql`
    SELECT
      o.*,
      ma.title AS title_a,
      ma.match_date AS date_a,
      ma.start_time AS time_a,
      mb.title AS title_b,
      mb.match_date AS date_b,
      mb.start_time AS time_b,
      json_agg(
        json_build_object(
          'matchId', d.match_id,
          'organizerId', d.organizer_id,
          'decision', d.decision,
          'decidedAt', d.decided_at
        )
        ORDER BY d.match_id
      ) AS decisions,
      COUNT(*) OVER()::int AS total

    FROM match_merge_offers o
    JOIN matches ma ON ma.id = o.match_a_id
    JOIN matches mb ON mb.id = o.match_b_id
    JOIN match_merge_offer_decisions d ON d.offer_id = o.id

    WHERE EXISTS (
      SELECT 1
      FROM match_merge_offer_decisions own
      WHERE own.offer_id = o.id
        AND own.organizer_id = ${userId}::uuid
    )

    AND (
      ${matchId}::uuid IS NULL
      OR o.match_a_id = ${matchId}::uuid
      OR o.match_b_id = ${matchId}::uuid
    )

    AND (
      ${state}::text IS NULL
      OR o.state = ${state}
    )

    GROUP BY
      o.id,
      ma.title,
      ma.match_date,
      ma.start_time,
      mb.title,
      mb.match_date,
      mb.start_time

    ORDER BY o.created_at DESC
    LIMIT ${p.limit}
    OFFSET ${(p.page - 1) * p.limit}
  `;

  return {
    offers: rows.map((r) => ({
      id: r.id,
      state: r.state,
      expiresAt: r.expires_at,
      canonicalMatchId: r.canonical_match_id,
      matches: [
        {
          id: r.match_a_id,
          title: r.title_a,
          startDate: r.date_a,
          startTime: r.time_a,
        },
        {
          id: r.match_b_id,
          title: r.title_b,
          startDate: r.date_b,
          startTime: r.time_b,
        },
      ],
      decisions: r.decisions,
    })),

    pagination: {
      ...p,
      total: rows[0]?.total ?? 0,
      hasMore: p.page * p.limit < (rows[0]?.total ?? 0),
    },
  };
};

export const getOffer = async (userId, offerId) => {
  await expireOffers();

  const rows = await sql`
    SELECT
      o.id,
      o.state,
      o.expires_at,
      o.canonical_match_id,
      json_agg(
        json_build_object(
          'matchId', d.match_id,
          'organizerId', d.organizer_id,
          'decision', d.decision,
          'decidedAt', d.decided_at
        )
        ORDER BY d.match_id
      ) AS decisions

    FROM match_merge_offers o
    JOIN match_merge_offer_decisions d
      ON d.offer_id = o.id

    WHERE o.id = ${offerId}::uuid
      AND EXISTS (
        SELECT 1
        FROM match_merge_offer_decisions own
        WHERE own.offer_id = o.id
          AND own.organizer_id = ${userId}::uuid
      )

    GROUP BY o.id
  `;

  if (!rows[0]) return null;

  return {
    id: rows[0].id,
    state: rows[0].state,
    expiresAt: rows[0].expires_at,
    canonicalMatchId: rows[0].canonical_match_id,
    decisions: rows[0].decisions.map((decision) => ({
      matchId: decision.matchId,
      organizerId: decision.organizerId,
      decision: decision.decision,
      decidedAt: decision.decidedAt,
    })),
  };
};

export const expireOffers = async () => {
  await sql`
    WITH expired AS (
      UPDATE match_merge_offers
      SET state = 'expired', updated_at = NOW()
      WHERE state IN ('pending', 'accepted_by_one')
        AND expires_at <= NOW()
      RETURNING id
    ),

    event AS (
      INSERT INTO match_merge_offer_events (offer_id, event_type)
      SELECT id, 'offer_expired'
      FROM expired
    ),

    notices AS (
      INSERT INTO notification_outbox (
        event_key,
        recipient_id,
        type,
        title,
        message,
        reference_id,
        reference_type
      )
      SELECT
        'match-merge:' || e.id::text ||
          ':expired:' || d.organizer_id::text,
        d.organizer_id,
        'match_merge_offer',
        'Match merge offer expired',
        'The match merge offer expired before both organisers accepted.',
        e.id,
        'match_merge_offer'
      FROM expired e
      JOIN match_merge_offer_decisions d ON d.offer_id = e.id
      ON CONFLICT (event_key) DO NOTHING
    )

    DELETE FROM match_merge_reservations r
    USING expired e
    WHERE r.offer_id = e.id
  `;
};

export const cancelOffer = async (userId, offerId) => {
  await expireOffers();

  const rows = await sql`
    WITH changed AS (
      UPDATE match_merge_offers o
      SET state = 'cancelled', updated_at = NOW()
      WHERE o.id = ${offerId}::uuid
        AND o.initiator_id = ${userId}::uuid
        AND o.state IN ('pending', 'accepted_by_one')
        AND o.expires_at > NOW()
      RETURNING o.*
    ),

    event AS (
      INSERT INTO match_merge_offer_events (
        offer_id,
        event_type,
        actor_id
      )
      SELECT id, 'offer_cancelled', ${userId}::uuid
      FROM changed
    ),

    notices AS (
      INSERT INTO notification_outbox (
        event_key,
        recipient_id,
        type,
        title,
        message,
        reference_id,
        reference_type,
        actor_id
      )
      SELECT
        'match-merge:' || c.id::text ||
          ':cancelled:' || d.organizer_id::text,
        d.organizer_id,
        'match_merge_offer',
        'Match merge offer cancelled',
        'A match merge offer was cancelled.',
        c.id,
        'match_merge_offer',
        ${userId}::uuid
      FROM changed c
      JOIN match_merge_offer_decisions d ON d.offer_id = c.id
      ON CONFLICT (event_key) DO NOTHING
    ),

    released AS (
      DELETE FROM match_merge_reservations r
      USING changed c
      WHERE r.offer_id = c.id
    )

    SELECT
      id,
      match_a_id,
      match_b_id,
      state,
      expires_at,
      canonical_match_id
    FROM changed
  `;

  if (!rows.length) {
    throw new Error("OFFER_NOT_CANCELLABLE");
  }

  return formatOffer(rows[0]);
};


export const decideOffer = async (userId, offerId, action) => {
  if (!["accept", "decline"].includes(action)) {
    throw new Error("INVALID_ACTION");
  }

  try {
    const rows = await sql`
      SELECT decide_match_merge_offer(
        ${offerId}::uuid,
        ${userId}::uuid,
        ${action}
      ) AS result
    `;

    return rows[0]?.result ?? null;
  } catch (err) {
    console.error("[decideOffer] PostgreSQL operation failed:", {
      message: err?.message,
      code: err?.code,
      detail: err?.detail,
      hint: err?.hint,
      constraint: err?.constraint,
      table: err?.table,
      where: err?.where,
      stack: err?.stack,
    });

    throw err;
  }
};
