import { sql } from "../config/db.js";
import { parseTimeToMinutes, validateMatchDuration } from "../utils/matchDuration.js";
import { isValidMatchSkillLevel } from "../utils/matchSkillLevel.js";
import { depositRupeesToPaise } from "../utils/matchDepositAmount.js";
import { assertMatchCanBeEdited, assertMatchCapacity, assertMatchPriceChangeAllowed } from "../utils/matchLifecycle.js";

/**
 * Resolve a sport name to its ID.
 * @param {string} sportName - e.g. "Badminton"
 * @returns {number|null}
 */
const resolveSportId = async (sportName) => {
  const rows = await sql`SELECT id FROM sports WHERE name = ${sportName} LIMIT 1`;
  return rows[0]?.id ?? null;
};
/**
 * Get upcoming public matches for the host's match-to-match screen.
 *
 * Does not exclude the user's own matches, dismissed matches, or matches
 * with existing join requests. Does not enforce merge compatibility rules.
 *
 * Private and group-only matches are intentionally excluded.
 */
export const getUpcomingMatchesForMerger = async ({
  excludeMatchId = null,
  limit = 50,
  page = 1,
} = {}) => {
  // const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
  // const safePage = Math.max(Number(page) || 1, 1);
  const parsedLimit = Number.parseInt(limit, 10);
const parsedPage = Number.parseInt(page, 10);

const safeLimit = Number.isFinite(parsedLimit)
  ? Math.min(Math.max(parsedLimit, 1), 100)
  : 50;

const safePage = Number.isFinite(parsedPage)
  ? Math.max(parsedPage, 1)
  : 1;
  const offset = (safePage - 1) * safeLimit;

  let conditions = sql`
    m.status IN ('open', 'full')
    AND m.visibility = 'public'
    AND (
      m.match_date > (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
      OR (
        m.match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
        AND m.start_time > (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
      )
    )
  `;

  if (excludeMatchId) {
    conditions = sql`${conditions} AND m.id <> ${excludeMatchId}`;
  }

  const rows = await sql`
    SELECT
      m.*,
      s.name AS sport_name,
      COALESCE(
        NULLIF(
          TRIM(
            COALESCE(p.first_name, '') || ' ' ||
            COALESCE(p.last_name, '')
          ),
          ''
        ),
        u.display_name
      ) AS creator_display_name,
      u.photo_url AS creator_photo_url,
      p.skill_level AS creator_skill_level,
      g.name AS group_name,
      (
        SELECT COUNT(*)::int
        FROM group_members gm
        WHERE gm.group_id = m.group_id
      ) AS group_member_count
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = m.creator_id
    LEFT JOIN profiles p ON p.user_id = m.creator_id
    LEFT JOIN groups g ON g.id = m.group_id
    WHERE ${conditions}
    ORDER BY m.match_date ASC, m.start_time ASC
    LIMIT ${safeLimit}
    OFFSET ${offset}
  `;

  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM matches m
    WHERE ${conditions}
  `;

  const total = countRows[0]?.total ?? 0;

  const matches = rows.map((row) => ({
    ...formatMatch(row),
    sport: row.sport_name,
    groupName: row.group_name ?? null,
    groupMemberCount: row.group_member_count ?? null,
    creator: {
      id: row.creator_id,
      displayName: row.creator_display_name,
      photoUrl: row.creator_photo_url,
      skillLevel: row.creator_skill_level,
    },
  }));

  return {
    matches,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      hasMore: offset + safeLimit < total,
    },
  };
};
/**
 * Create a new match.
 * Title is auto-generated as "<Sport> pickup".
 */
export const createMatch = async ({
  creatorId,
  sportName,
  title: customTitle = null,
  matchType = "casual",
  matchDate,
  startTime = null,
  endTime = null,
  timeFlexible = false,
  maxPlayers,
  skillLevel = "intermediate",
  depositAmount = 0,
  visibility = "public",
  locationText = null,
  city = null,
  latitude = null,
  longitude = null,
  groupId = null,
  venueId = null,
}) => {
  assertMatchCapacity(maxPlayers, 0);
  depositRupeesToPaise(depositAmount);
  if (!isValidMatchSkillLevel(skillLevel)) {
    throw new Error("INVALID_SKILL_LEVEL");
  }

  const sportId = await resolveSportId(sportName);
  if (!sportId) throw new Error("SPORT_NOT_FOUND");

  if (venueId !== null) {
    const venueRows = await sql`
      SELECT 1 FROM venues v JOIN venue_sports vs ON vs.venue_id = v.id
      WHERE v.id = ${venueId} AND v.deleted_at IS NULL AND vs.sport_id = ${sportId} LIMIT 1
    `;
    if (!venueRows.length) throw new Error("VENUE_SPORT_UNAVAILABLE");
  }

  // Duration is always derived from start_time/end_time, never trusted from
  // a client-supplied field. No-op for flexible-time matches with no
  // end_time — nothing to validate without both ends.
  validateMatchDuration(sportName, startTime, endTime);

  const title = customTitle?.trim() || `${sportName} pickup`;


const normalizedCity =
  typeof city === "string"
    ? city.trim().replace(/\s+/g, " ") || null
    : null;

if (normalizedCity && normalizedCity.length > 100) {
  throw new Error("CITY_TOO_LONG");
}
  // Validate group exists if groupId is provided
  // Supports both squad groups (groups table) and chat groups (conversations table)
  let validGroupId = null;
  let chatGroupConversationId = null; // set when the group is a chat-only group
  let groupMemberCount = 1; // default: just the creator
  if (groupId) {
    // Try squad group first
    const squadRows = await sql`
      SELECT g.id,
        (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.id) AS member_count
      FROM groups g
      WHERE g.id = ${groupId}
      LIMIT 1
    `;
    if (squadRows.length > 0) {
      validGroupId = groupId;
      groupMemberCount = squadRows[0].member_count || 1;
    } else {
      // Try chat group (conversation UUID)
      const convRows = await sql`
        SELECT c.id,
          (SELECT COUNT(*)::int FROM conversation_participants cp WHERE cp.conversation_id = c.id) AS member_count
        FROM conversations c
        WHERE c.id = ${groupId}::uuid AND c.type = 'group'
        LIMIT 1
      `;
      if (convRows.length > 0) {
        // Can't store conversation ID in matches.group_id (FK to groups table)
        // but we still need to add the chat group's members to the match
        validGroupId = null;
        chatGroupConversationId = convRows[0].id;
        groupMemberCount = convRows[0].member_count || 1;
      } else {
        throw new Error("GROUP_NOT_FOUND");
      }
    }
  }

  // Validate group member count doesn't exceed maxPlayers
  if (groupMemberCount > maxPlayers) throw new Error("GROUP_TOO_LARGE");

  // Atomic: insert match + match conversation + add creator + add all group members
  // Three paths:
  //   1. Squad group (validGroupId) — members from group_members table
  //   2. Chat group (chatGroupConversationId) — members from conversation_participants table
  //   3. No group — just the creator
  let rows;
  if (validGroupId) {
    // ── Path 1: Squad group ──────────────────────────────────────────────────
    rows = await sql`
      WITH new_match AS (
        INSERT INTO matches (
          creator_id, sport_id, title, match_type,
          match_date, start_time, end_time, time_flexible,
          max_players, current_players, skill_level, deposit_amount,
          visibility, location_text, city, latitude, longitude, group_id, venue_id
        )
        VALUES (
          ${creatorId}, ${sportId}, ${title}, ${matchType},
          ${matchDate}, ${startTime}, ${endTime}, ${timeFlexible},
          ${maxPlayers}, ${groupMemberCount}, ${skillLevel}, ${depositAmount},
          ${visibility}, ${locationText}, ${normalizedCity}, ${latitude}, ${longitude}, ${validGroupId}, ${venueId}
        )
        RETURNING *
      ),
      new_conv AS (
        INSERT INTO conversations (type, name, avatar_color, match_id, created_by)
        SELECT 'group', title, '#6366f1', id, ${creatorId}::uuid FROM new_match
        RETURNING id, match_id
      ),
      creator_part AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT new_conv.id, ${creatorId}::uuid FROM new_conv
        ON CONFLICT DO NOTHING
        RETURNING conversation_id
      ),
      group_conv_parts AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT new_conv.id, gm.user_id
        FROM new_conv
        CROSS JOIN group_members gm
        WHERE gm.group_id = ${validGroupId}::uuid
          AND gm.user_id != ${creatorId}::uuid
        ON CONFLICT DO NOTHING
      ),
      group_join_requests AS (
        INSERT INTO match_join_requests (match_id, requester_id, status)
        SELECT new_match.id, gm.user_id, 'accepted'
        FROM new_match
        CROSS JOIN group_members gm
        WHERE gm.group_id = ${validGroupId}::uuid
          AND gm.user_id != ${creatorId}::uuid
        ON CONFLICT (match_id, requester_id) DO NOTHING
      )
      SELECT m.*, c.id AS chat_conversation_id
      FROM new_match m
      CROSS JOIN new_conv c
    `;
  } else if (chatGroupConversationId) {
    // ── Path 2: Chat group — members come from conversation_participants ─────
    // We can't store chatGroupConversationId in matches.group_id (FK to groups).
    // Instead we add all chat group members as accepted join requests + to the
    // new match conversation.
    rows = await sql`
      WITH new_match AS (
        INSERT INTO matches (
  creator_id, sport_id, title, match_type,
  match_date, start_time, end_time, time_flexible,
  max_players, current_players, skill_level, deposit_amount,
  visibility, location_text, city, latitude, longitude, group_id, venue_id
)
        VALUES (
          ${creatorId}, ${sportId}, ${title}, ${matchType},
          ${matchDate}, ${startTime}, ${endTime}, ${timeFlexible},
          ${maxPlayers}, ${groupMemberCount}, ${skillLevel}, ${depositAmount},
          ${visibility}, ${locationText}, ${normalizedCity}, ${latitude}, ${longitude}, ${null}, ${venueId}
        )
        RETURNING *
      ),
      new_conv AS (
        INSERT INTO conversations (type, name, avatar_color, match_id, created_by)
        SELECT 'group', title, '#6366f1', id, ${creatorId}::uuid FROM new_match
        RETURNING id, match_id
      ),
      creator_part AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT new_conv.id, ${creatorId}::uuid FROM new_conv
        ON CONFLICT DO NOTHING
        RETURNING conversation_id
      ),
      chat_group_conv_parts AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT new_conv.id, cp.user_id
        FROM new_conv
        CROSS JOIN conversation_participants cp
        WHERE cp.conversation_id = ${chatGroupConversationId}::uuid
          AND cp.user_id != ${creatorId}::uuid
        ON CONFLICT DO NOTHING
      ),
      chat_group_join_requests AS (
        INSERT INTO match_join_requests (match_id, requester_id, status)
        SELECT new_match.id, cp.user_id, 'accepted'
        FROM new_match
        CROSS JOIN conversation_participants cp
        WHERE cp.conversation_id = ${chatGroupConversationId}::uuid
          AND cp.user_id != ${creatorId}::uuid
        ON CONFLICT (match_id, requester_id) DO NOTHING
      )
      SELECT m.*, c.id AS chat_conversation_id
      FROM new_match m
      CROSS JOIN new_conv c
    `;
  } else {
    // ── Path 3: No group — just creator ──────────────────────────────────────
    rows = await sql`
      WITH new_match AS (
       INSERT INTO matches (
  creator_id, sport_id, title, match_type,
  match_date, start_time, end_time, time_flexible,
  max_players, current_players, skill_level, deposit_amount,
  visibility, location_text, city, latitude, longitude, group_id, venue_id
)
        VALUES (
          ${creatorId}, ${sportId}, ${title}, ${matchType},
          ${matchDate}, ${startTime}, ${endTime}, ${timeFlexible},
          ${maxPlayers}, 1, ${skillLevel}, ${depositAmount},
          ${visibility}, ${locationText}, ${normalizedCity}, ${latitude}, ${longitude}, ${null}, ${venueId}
        )
        RETURNING *
      ),
      new_conv AS (
        INSERT INTO conversations (type, name, avatar_color, match_id, created_by)
        SELECT 'group', title, '#6366f1', id, ${creatorId}::uuid FROM new_match
        RETURNING id, match_id
      ),
      new_part AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT new_conv.id, ${creatorId}::uuid FROM new_conv
        ON CONFLICT DO NOTHING
      )
      SELECT m.*, c.id AS chat_conversation_id
      FROM new_match m
      CROSS JOIN new_conv c
    `;
  }

  return {
    ...formatMatch(rows[0]),
    chatConversationId: rows[0].chat_conversation_id,
  };
};

/** Create and link one match from an accepted Play Call, atomically. */
export const createMatchFromPlayCall = async (playCallId, creatorId, input = {}) => {
  const [call] = await sql`
    SELECT pc.id, pc.sender_id, pc.recipient_id, pc.sport_id, pc.format, pc.status,
           pc.match_id, s.name AS sport_name
    FROM play_calls pc
    JOIN sports s ON s.id = pc.sport_id
    WHERE pc.id = ${playCallId}::uuid
    LIMIT 1
  `;
  if (!call) throw new Error("PLAY_CALL_NOT_ACCESSIBLE");
  if (call.sender_id !== creatorId) throw new Error("NOT_PLAY_CALL_SENDER");
  if (call.status !== "accepted") throw new Error("PLAY_CALL_NOT_ACCEPTED");
  if (call.match_id) throw new Error("PLAY_CALL_MATCH_ALREADY_CREATED");

  if (Number(input.maxPlayers) < 2) throw new Error("INVALID_MAX_PLAYERS");
  const maxPlayers = assertMatchCapacity(input.maxPlayers, 2);
  const depositAmount = input.depositAmount ?? 0;
  depositRupeesToPaise(depositAmount);
  const skillLevel = input.skillLevel ?? "intermediate";
  if (!isValidMatchSkillLevel(skillLevel)) throw new Error("INVALID_SKILL_LEVEL");
  const matchType = input.matchType ?? "casual";
  if (!["casual", "competitive", "practice"].includes(matchType)) {
    throw new Error("INVALID_MATCH_TYPE");
  }
  const visibility = input.visibility ?? "public";
  if (!["public", "private", "group_only"].includes(visibility)) {
    throw new Error("INVALID_VISIBILITY");
  }
  if (visibility === "group_only") throw new Error("PLAY_CALL_GROUP_VISIBILITY_UNAVAILABLE");
  const matchDate = input.matchDate;
  const parsedMatchDate = typeof matchDate === "string"
    ? new Date(`${matchDate}T00:00:00.000Z`)
    : null;
  if (
    typeof matchDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(matchDate) ||
    !parsedMatchDate ||
    Number.isNaN(parsedMatchDate.getTime()) ||
    parsedMatchDate.toISOString().slice(0, 10) !== matchDate
  ) {
    throw new Error("INVALID_MATCH_DATE");
  }
  const timeFlexible = input.timeFlexible === true;
  const startTime = input.startTime || null;
  const endTime = input.endTime || null;
  if (!timeFlexible && !startTime) throw new Error("START_TIME_REQUIRED");
  validateMatchDuration(call.sport_name, startTime, endTime);
  const businessClock = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: BUSINESS_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  const businessToday = `${businessClock.year}-${businessClock.month}-${businessClock.day}`;
  const currentBusinessMinutes = Number(businessClock.hour) * 60 + Number(businessClock.minute);
  if (
    matchDate < businessToday ||
    (matchDate === businessToday && startTime && parseTimeToMinutes(startTime) <= currentBusinessMinutes)
  ) {
    throw new Error("MATCH_START_IN_PAST");
  }
  const city = typeof input.city === "string" ? input.city.trim().replace(/\s+/g, " ") : "";
  if (city.length > 100) throw new Error("CITY_TOO_LONG");
  const locationText = typeof input.locationText === "string" ? input.locationText.trim() : null;
  if (locationText && locationText.length > 250) throw new Error("LOCATION_TOO_LONG");
  const title = typeof input.title === "string" && input.title.trim()
    ? input.title.trim()
    : `${call.sport_name} pickup`;
  if (title.length > 120) throw new Error("TITLE_TOO_LONG");

  const [row] = await sql`
    WITH eligible_call AS MATERIALIZED (
      SELECT pc.id, pc.sender_id, pc.recipient_id, pc.sport_id, pc.format
      FROM play_calls pc
      WHERE pc.id = ${playCallId}::uuid
        AND pc.sender_id = ${creatorId}::uuid
        AND pc.status = 'accepted'
        AND pc.match_id IS NULL
      FOR UPDATE
    ),
    new_match AS (
      INSERT INTO matches (
        creator_id, sport_id, title, match_type, match_date, start_time, end_time,
        time_flexible, max_players, current_players, skill_level, deposit_amount,
        visibility, location_text, city, latitude, longitude, format, status
      )
      SELECT ${creatorId}::uuid, ec.sport_id, ${title}, ${matchType}, ${matchDate}::date,
        ${startTime}::time, ${endTime}::time, ${timeFlexible}, ${maxPlayers}, 2,
        ${skillLevel}, ${depositAmount}, ${visibility}, ${locationText},
        NULLIF(${city}, ''), ${input.latitude ?? null}, ${input.longitude ?? null},
        ec.format, CASE WHEN ${maxPlayers} = 2 THEN 'full' ELSE 'open' END
      FROM eligible_call ec
      RETURNING *
    ),
    new_conversation AS (
      INSERT INTO conversations (type, name, avatar_color, match_id, created_by)
      SELECT 'group', nm.title, '#6366f1', nm.id, ${creatorId}::uuid FROM new_match nm
      RETURNING id, match_id
    ),
    participants AS (
      INSERT INTO conversation_participants (conversation_id, user_id)
      SELECT nc.id, ec.sender_id FROM new_conversation nc CROSS JOIN eligible_call ec
      UNION
      SELECT nc.id, ec.recipient_id FROM new_conversation nc CROSS JOIN eligible_call ec
      ON CONFLICT DO NOTHING
      RETURNING conversation_id
    ),
    accepted_participant AS (
      INSERT INTO match_join_requests (match_id, requester_id, status)
      SELECT nm.id, ec.recipient_id, 'accepted'
      FROM new_match nm CROSS JOIN eligible_call ec
      ON CONFLICT (match_id, requester_id) DO NOTHING
      RETURNING match_id
    ),
    linked_call AS (
      UPDATE play_calls pc SET match_id = nm.id, updated_at = NOW()
      FROM new_match nm, eligible_call ec
      WHERE pc.id = ec.id AND pc.match_id IS NULL
      RETURNING pc.id
    )
    SELECT nm.*, nc.id AS chat_conversation_id
    FROM new_match nm
    JOIN new_conversation nc ON nc.match_id = nm.id
    CROSS JOIN (SELECT COUNT(*) FROM participants) participant_write
    CROSS JOIN (SELECT COUNT(*) FROM accepted_participant) accepted_write
    CROSS JOIN linked_call
  `;

  if (!row) {
    const [current] = await sql`SELECT match_id FROM play_calls WHERE id = ${playCallId}::uuid`;
    if (current?.match_id) throw new Error("PLAY_CALL_MATCH_ALREADY_CREATED");
    throw new Error("PLAY_CALL_NOT_CREATABLE");
  }
  return {
    ...formatMatch(row),
    chatConversationId: row.chat_conversation_id,
    playCallRecipientId: call.recipient_id,
  };
};

/**
 * Get a single match by ID with creator info.
 *
 * Visibility: same public/group_only inclusion rule as getMatchesFeed
 * (group_only is not yet actually membership-checked there either — see
 * that function's doc comment), plus the creator can always see their own
 * match regardless of visibility. Anything else (private, and not the
 * requester's own) is treated as not found, matching this codebase's
 * existing convention of returning null rather than a separate 403 for an
 * unauthorized by-ID lookup (see bookings.service.js, updateMatch/
 * cancelMatch below) — this also avoids letting the response confirm
 * whether a private match with that ID exists.
 */
export const getMatchById = async (matchId, requesterId) => {
  const rows = await sql`
    SELECT
      m.*,
      s.name AS sport_name,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS creator_display_name,
      u.photo_url AS creator_photo_url,
      p.skill_level AS creator_skill_level,
      c.id AS chat_conversation_id
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = m.creator_id
    LEFT JOIN profiles p ON p.user_id = m.creator_id
    LEFT JOIN conversations c ON c.match_id = m.id
    WHERE m.id = ${matchId}
      AND (
        m.visibility = 'public'
        OR (
          m.visibility = 'group_only'
          AND (
            EXISTS (
              SELECT 1 FROM group_members gm
              WHERE gm.group_id = m.group_id AND gm.user_id = ${requesterId}::uuid
            )
            OR EXISTS (
              SELECT 1 FROM match_join_requests jr
              WHERE jr.match_id = m.id AND jr.requester_id = ${requesterId}::uuid
                AND jr.status = 'accepted'
            )
          )
        )
        OR m.creator_id = ${requesterId}
      )
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  const row = rows[0];
  return {
    ...formatMatch(row),
    sport: row.sport_name,
    chatConversationId: row.chat_conversation_id ?? null,
    creator: {
      id: row.creator_id,
      displayName: row.creator_display_name,
      photoUrl: row.creator_photo_url,
      skillLevel: row.creator_skill_level,
    },
  };
};

/** True only for a match creator or an accepted match participant. */
export const canAccessMatchRealtime = async (matchId, userId) => {
  const rows = await sql`
    SELECT 1
    FROM matches m
    WHERE m.id = ${matchId}::uuid
      AND (
        m.creator_id = ${userId}::uuid
        OR EXISTS (
          SELECT 1
          FROM match_join_requests jr
          WHERE jr.match_id = m.id
            AND jr.requester_id = ${userId}::uuid
            AND jr.status = 'accepted'
        )
      )
    LIMIT 1
  `;
  return rows.length > 0;
};

/**
 * Get the match feed for a user.
 *
 * Rules:
 *  - Public matches: visible to everyone
 *  - Group-only matches: visible only to members of that group
 *  - Private matches: not shown in feed (invite-only)
 *  - Excludes user's own matches
 *  - Excludes dismissed matches
 *  - Excludes matches user already requested to join
 *  - Only shows open/full matches (not cancelled/expired)
 *  - Only shows future matches (match_date >= today)
 */
export const getMatchesFeed = async (
  userId,
  { sport, skillLevel, matchType, visibility, city = null, sort = "soonest", latitude = null, longitude = null, limit = 10, page = 1 },
) => {
  const validCoordinate = (value, min, max) => value !== null && value !== "" && value !== undefined && Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max;
  if (!["soonest", "nearest", "reliable_organizer"].includes(sort)) throw new Error("INVALID_MATCH_SORT");
  if (sort === "nearest" && (!validCoordinate(latitude, -90, 90) || !validCoordinate(longitude, -180, 180))) throw new Error("MATCH_SORT_COORDINATES_REQUIRED");
  const offset = (page - 1) * limit;
  const businessDate = sql`(NOW() AT TIME ZONE ${BUSINESS_TZ})::date`;
  const businessTime = sql`(NOW() AT TIME ZONE ${BUSINESS_TZ})::time`;

  // Build WHERE conditions dynamically
  let conditions = sql`
    m.creator_id != ${userId}
    AND m.status IN ('open')
    AND (
      m.match_date > ${businessDate}
      OR (m.match_date = ${businessDate} AND m.start_time > ${businessTime})
    )
    AND m.id NOT IN (SELECT match_id FROM match_dismissed WHERE user_id = ${userId})
    AND m.id NOT IN (SELECT match_id FROM match_join_requests WHERE requester_id = ${userId})
    AND (
      m.visibility = 'public'
      OR (
        m.visibility = 'group_only'
        AND (
          EXISTS (
            SELECT 1 FROM group_members gm
            WHERE gm.group_id = m.group_id AND gm.user_id = ${userId}::uuid
          )
          OR EXISTS (
            SELECT 1 FROM match_join_requests jr
            WHERE jr.match_id = m.id AND jr.requester_id = ${userId}::uuid
              AND jr.status = 'accepted'
          )
        )
      )
    )
  `;

  // Optional sport filter
  if (sport) {
    const sportId = await resolveSportId(sport);
    if (sportId) {
      conditions = sql`${conditions} AND m.sport_id = ${sportId}`;
    }
  }

  // Optional skill level filter
  if (skillLevel) {
    conditions = sql`${conditions} AND m.skill_level = ${skillLevel}`;
  }

  // Optional match type filter
  if (matchType) {
    conditions = sql`${conditions} AND m.match_type = ${matchType}`;
  }

  // Optional visibility filter (public / group_only)
  if (visibility) {
    conditions = sql`${conditions} AND m.visibility = ${visibility}`;
  }

  if (city) {
    const normalizedCity = String(city).trim().replace(/\s+/g, " ");
    if (normalizedCity.length > 100) throw new Error("INVALID_MATCH_CITY");
    if (normalizedCity) {
      conditions = sql`${conditions} AND LOWER(TRIM(COALESCE(NULLIF(m.city, ''), v.city))) = LOWER(${normalizedCity})`;
    }
  }

  const matchLatitude = sql`CASE WHEN m.latitude IS NOT NULL AND m.longitude IS NOT NULL THEN m.latitude ELSE v.location[1] END`;
  const matchLongitude = sql`CASE WHEN m.latitude IS NOT NULL AND m.longitude IS NOT NULL THEN m.longitude ELSE v.location[0] END`;
  const distanceExpression = sort === "nearest" ? sql`CASE
    WHEN ${matchLatitude} IS NULL OR ${matchLongitude} IS NULL THEN NULL
    ELSE 6371 * 2 * ASIN(SQRT(LEAST(1, POWER(SIN(RADIANS(${matchLatitude} - ${Number(latitude)}) / 2), 2)
      + COS(RADIANS(${Number(latitude)})) * COS(RADIANS(${matchLatitude}))
      * POWER(SIN(RADIANS(${matchLongitude} - ${Number(longitude)}) / 2), 2)))) END` : sql`NULL`;
  const orderExpression = sort === "nearest"
    ? sql`distance_km ASC NULLS LAST, m.match_date ASC, m.start_time ASC, m.id ASC`
    : sort === "reliable_organizer"
      ? sql`organizer_reliability DESC NULLS LAST, m.match_date ASC, m.start_time ASC, m.id ASC`
      : sql`m.match_date ASC, m.start_time ASC, m.id ASC`;

  const rows = await sql`
    SELECT
      m.*,
      ${distanceExpression} AS distance_km,
      CASE WHEN EXISTS (SELECT 1 FROM match_attendance ma WHERE ma.user_id = m.creator_id)
        THEN p.reliability_score ELSE NULL END AS organizer_reliability,
      s.name AS sport_name,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS creator_display_name,
      u.photo_url AS creator_photo_url,
      p.skill_level AS creator_skill_level,
      g.name  AS group_name,
      (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = m.group_id) AS group_member_count
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = m.creator_id
    LEFT JOIN profiles p ON p.user_id = m.creator_id
    LEFT JOIN groups g ON g.id = m.group_id
    LEFT JOIN venues v ON v.id = m.venue_id
    WHERE ${conditions}
    ORDER BY ${orderExpression}
    LIMIT ${limit} OFFSET ${offset}
  `;

  // Count total for pagination
  const countRows = await sql`
    SELECT COUNT(*)::int AS total
    FROM matches m
    LEFT JOIN venues v ON v.id = m.venue_id
    WHERE ${conditions}
  `;

  const total = countRows[0]?.total ?? 0;

  const matches = rows.map((row) => ({
    ...formatMatch(row),
    sport: row.sport_name,
    groupName: row.group_name ?? null,
    groupMemberCount: row.group_member_count ?? null,
    creator: {
      id: row.creator_id,
      displayName: row.creator_display_name,
      photoUrl: row.creator_photo_url,
      skillLevel: row.creator_skill_level,
      reliabilityScore: row.organizer_reliability == null ? null : Number(row.organizer_reliability),
    },
    distanceKm: row.distance_km == null ? null : Number(row.distance_km),
  }));

  return {
    matches,
    pagination: {
      page,
      limit,
      total,
      hasMore: offset + limit < total,
    },
  };
};

/**
 * Get all matches created by a user.
 * Includes the match's group chat conversation ID (null if not yet created).
 */
export const getMyCreatedMatches = async (userId) => {
  const rows = await sql`
    SELECT m.*, s.name AS sport_name,
           c.id AS chat_conversation_id,
           g.name AS group_name,
           (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = m.group_id) AS group_member_count
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    LEFT JOIN conversations c ON c.match_id = m.id
    LEFT JOIN groups g ON g.id = m.group_id
    WHERE m.creator_id = ${userId}
    ORDER BY m.created_at DESC
  `;
  return rows.map((r) => ({
    ...formatMatch(r),
    sport: r.sport_name,
    chatConversationId: r.chat_conversation_id ?? null,
    groupName: r.group_name ?? null,
    groupMemberCount: r.group_member_count ?? null,
  }));
};

/**
 * Get all matches where a user has an accepted join request.
 * Includes the match's group chat conversation ID — only populated when the
 * user is a participant (i.e. their join request was accepted and they were
 * added to the conversation).
 */
export const getMyJoinedMatches = async (userId) => {
  const rows = await sql`
    SELECT
      m.*, s.name AS sport_name,
      COALESCE(NULLIF(TRIM(COALESCE(creator_p.first_name, '') || ' ' || COALESCE(creator_p.last_name, '')), ''), u.display_name) AS creator_display_name,
      u.photo_url AS creator_photo_url,
      c.id AS chat_conversation_id,
      g.name AS group_name,
      (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = m.group_id) AS group_member_count
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = m.creator_id
    LEFT JOIN profiles creator_p ON creator_p.user_id = m.creator_id
    JOIN match_join_requests jr ON jr.match_id = m.id
    LEFT JOIN conversations c ON c.match_id = m.id
    LEFT JOIN conversation_participants cp
      ON cp.conversation_id = c.id AND cp.user_id = ${userId}::uuid
    LEFT JOIN groups g ON g.id = m.group_id
    WHERE jr.requester_id = ${userId} AND jr.status = 'accepted'
    AND (c.id IS NULL OR cp.user_id IS NOT NULL)
    ORDER BY m.match_date ASC, m.start_time ASC
  `;
  return rows.map((r) => ({
    ...formatMatch(r),
    sport: r.sport_name,
    creator: {
      id: r.creator_id,
      displayName: r.creator_display_name,
      photoUrl: r.creator_photo_url,
    },
    chatConversationId: r.chat_conversation_id ?? null,
    groupName: r.group_name ?? null,
    groupMemberCount: r.group_member_count ?? null,
  }));
};

// India-based product — business-time comparisons ("has this match already
// happened?") use this timezone, matching the existing convention in
// venues.service.js rather than the DB server's raw clock.
const BUSINESS_TZ = "Asia/Kolkata";

/**
 * Count of matches "played" by a user: matches they created OR have an
 * accepted join request for, excluding cancelled matches, counting only
 * matches whose date/time has already passed.
 *
 * Deliberately does NOT use profiles.matches_played (confirmed dead — never
 * written anywhere) or matches.status = 'completed' (never set by any
 * service; matches never auto-transition after their date passes since
 * expireOldMatches() isn't wired to any scheduler). match_date/start_time
 * compared against business-time "now" is the only currently-reliable signal.
 *
 * Single query, UNION (not UNION ALL) so the result is correct even if the
 * creator/joiner sets were ever not disjoint, defense-in-depth alongside the
 * existing CANNOT_JOIN_OWN_MATCH guard in createJoinRequest.
 */
export const getMatchesPlayedCount = async (userId) => {
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM (
      SELECT m.id
      FROM matches m
      WHERE m.creator_id = ${userId}
        AND m.status NOT IN ('cancelled', 'merged')
        AND (
          m.match_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
          OR (
            m.match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
            AND m.start_time <= (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
          )
        )

      UNION

      SELECT m.id
      FROM matches m
      JOIN match_join_requests jr ON jr.match_id = m.id
      WHERE jr.requester_id = ${userId}
        AND jr.status = 'accepted'
        AND m.status NOT IN ('cancelled', 'merged')
        AND (
          m.match_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
          OR (
            m.match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
            AND m.start_time <= (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
          )
        )
    ) AS played_matches
  `;
  return rows[0]?.count ?? 0;
};

/**
 * Shared query builder for the Profile "Upcoming"/"Recent" match preview
 * (GET /profile/me/matches-preview). Same ownership definition as
 * getMatchesPlayedCount (created OR accepted-joined, never cancelled),
 * just flipping the date direction and returning full display rows instead
 * of a count.
 *
 * time_flexible handling: matches.start_time is NOT NULL at the schema
 * level (scripts/migrations/008_matches.sql) and every row createMatch()
 * ever inserts carries a real value — the mobile client always submits a
 * concrete start/end time regardless of the "time is flexible" toggle,
 * which is purely an advisory display flag, not a signal of a missing/
 * unreliable time. So match_date/start_time is always safe to compare here
 * without a null-guard, for both flexible and fixed-time matches alike —
 * verified against the schema before writing this, not assumed.
 *
 * @param {string} userId
 * @param {"upcoming"|"recent"} direction
 * @param {number} limit
 */
const queryMatchesPreview = async (userId, direction, limit) => {
  const futureCheck = sql`
    (
      m.match_date > (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
      OR (
        m.match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
        AND m.start_time > (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
      )
    )
  `;
  const pastCheck = sql`
    (
      m.match_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
      OR (
        m.match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
        AND m.start_time <= (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
      )
    )
  `;
  const dateCheck = direction === "upcoming" ? futureCheck : pastCheck;
  const order =
    direction === "upcoming"
      ? sql`ORDER BY m.match_date ASC, m.start_time ASC`
      : sql`ORDER BY m.match_date DESC, m.start_time DESC`;

  const rows = await sql`
    WITH relevant_matches AS (
      SELECT m.id
      FROM matches m
      WHERE m.creator_id = ${userId}
        AND m.status NOT IN ('cancelled', 'merged')
        AND ${dateCheck}

      UNION

      SELECT m.id
      FROM matches m
      JOIN match_join_requests jr ON jr.match_id = m.id
      WHERE jr.requester_id = ${userId}
        AND jr.status = 'accepted'
        AND m.status NOT IN ('cancelled', 'merged')
        AND ${dateCheck}
    )
    SELECT
      m.*,
      s.name AS sport_name,
      (m.creator_id = ${userId}) AS is_creator,
      COALESCE(NULLIF(TRIM(COALESCE(creator_p.first_name, '') || ' ' || COALESCE(creator_p.last_name, '')), ''), u.display_name) AS creator_display_name,
      u.photo_url AS creator_photo_url,
      g.name AS group_name
    FROM matches m
    JOIN relevant_matches rm ON rm.id = m.id
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = m.creator_id
    LEFT JOIN profiles creator_p ON creator_p.user_id = m.creator_id
    LEFT JOIN groups g ON g.id = m.group_id
    ${order}
    LIMIT ${limit}
  `;

  return rows.map((r) => ({
    ...formatMatch(r),
    sport: r.sport_name,
    isCreator: r.is_creator,
    // Real creator info — only meaningful for matches the user joined
    // rather than created (mobile decides whether to render it based on
    // isCreator). Never a fabricated "opponent."
    creator: {
      id: r.creator_id,
      displayName: r.creator_display_name,
      photoUrl: r.creator_photo_url,
    },
    groupName: r.group_name ?? null,
  }));
};

/**
 * Up to `limit` of a user's upcoming matches (created or accepted-joined,
 * not cancelled, not yet started), soonest first.
 */
export const getUpcomingMatchesForUser = (userId, limit = 5) =>
  queryMatchesPreview(userId, "upcoming", limit);

/**
 * Up to `limit` of a user's most recent past matches (created or
 * accepted-joined, not cancelled, already started), most recent first.
 */
export const getRecentMatchesForUser = (userId, limit = 4) =>
  queryMatchesPreview(userId, "recent", limit);

/**
 * Update a match (creator-only, partial update).
 */
export const updateMatch = async (matchId, creatorId, fields) => {
  // Verify ownership — also pulls the sport name + current match date/time so
  // a partial update (e.g. only endTime changed) can be validated against
  // the EFFECTIVE post-update duration, not just whichever field happened
  // to be sent.
  const existing = await sql`
    SELECT m.*, s.name AS sport_name,
           (m.match_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::date OR
            (m.match_date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date AND
             (m.time_flexible OR m.start_time <= (NOW() AT TIME ZONE 'Asia/Kolkata')::time))) AS has_started
    FROM matches m
    JOIN sports s ON s.id = m.sport_id
    WHERE m.id = ${matchId} AND m.creator_id = ${creatorId}
    LIMIT 1
  `;
  if (existing.length === 0) return null;

  const {
    title,
    sportName,
    matchType,
    matchDate,
    startTime,
    endTime,
    timeFlexible,
    maxPlayers,
    skillLevel,
    depositAmount,
    visibility,
    locationText,
    latitude,
    longitude,
    groupId,
    venueId,
    city,
  } = fields;

  if (existing[0].status === "merged") {
    const error = new Error("MATCH_ALREADY_MERGED");
    error.canonicalMatchId = existing[0].merged_into_match_id;
    throw error;
  }
  assertMatchCanBeEdited(existing[0]);
  if (title !== undefined && (typeof title !== "string" || !title.trim() || title.trim().length > 120)) {
    throw new Error("INVALID_MATCH_TITLE");
  }
  if (matchType !== undefined && !["casual", "competitive", "practice"].includes(matchType)) throw new Error("INVALID_MATCH_TYPE");
  if (visibility !== undefined && !["public", "group_only", "private"].includes(visibility)) throw new Error("INVALID_VISIBILITY");
  if (timeFlexible !== undefined && typeof timeFlexible !== "boolean") throw new Error("INVALID_TIME_FLEXIBLE");
  if (city !== undefined && (typeof city !== "string" || !city.trim() || city.trim().length > 100)) throw new Error("INVALID_CITY");
  if (locationText !== undefined && (typeof locationText !== "string" || locationText.trim().length > 250)) throw new Error("INVALID_LOCATION");
  if (matchDate !== undefined) {
    let validDate = false;
    if (typeof matchDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
      const parsedDate = new Date(`${matchDate}T00:00:00.000Z`);
      validDate = !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === matchDate;
    }
    if (!validDate) throw new Error("INVALID_MATCH_DATE");
  }
  let sportId = existing[0].sport_id;
  let effectiveSportName = existing[0].sport_name;
  if (sportName !== undefined) {
    if (typeof sportName !== "string" || !sportName.trim()) throw new Error("SPORT_NOT_FOUND");
    sportId = await resolveSportId(sportName.trim());
    if (!sportId) throw new Error("SPORT_NOT_FOUND");
    effectiveSportName = sportName.trim();
  }
  if (maxPlayers !== undefined) assertMatchCapacity(maxPlayers, existing[0].current_players);

  if (skillLevel !== undefined && skillLevel !== null && !isValidMatchSkillLevel(skillLevel)) {
    throw new Error("INVALID_SKILL_LEVEL");
  }
  if (depositAmount !== undefined && depositAmount !== null) {
    const updatedDepositPaise = depositRupeesToPaise(depositAmount);
    if (updatedDepositPaise !== depositRupeesToPaise(existing[0].deposit_amount)) {
      const activePayments = await sql`
        SELECT
          EXISTS (
            SELECT 1 FROM match_deposit_payments
            WHERE match_id = ${matchId}
              AND payment_status IN ('creating', 'created', 'paid')
              AND refund_status <> 'refunded'
          ) AS has_active_payment,
          EXISTS (
            SELECT 1 FROM match_join_requests
            WHERE match_id = ${matchId} AND status IN ('pending', 'accepted', 'bench_invited')
          ) AS has_active_join_request
      `;
      assertMatchPriceChangeAllowed({
        hasActivePayment: activePayments[0]?.has_active_payment,
        hasActiveJoinRequest: activePayments[0]?.has_active_join_request,
      });
    }
  }

  const effectiveVenueId = venueId ?? existing[0].venue_id;
  if (effectiveVenueId !== null && (venueId !== undefined || sportName !== undefined)) {
    const venueRows = await sql`
      SELECT 1 FROM venues v JOIN venue_sports vs ON vs.venue_id = v.id
      WHERE v.id = ${effectiveVenueId} AND v.deleted_at IS NULL AND vs.sport_id = ${sportId} LIMIT 1
    `;
    if (!venueRows.length) throw new Error("VENUE_SPORT_UNAVAILABLE");
  }

  // Duration is always derived from the effective start/end time, never
  // trusted from a client-supplied field — same rule as createMatch.
  const effectiveStartTime = startTime ?? existing[0].start_time;
  const effectiveEndTime = endTime ?? existing[0].end_time;
  if (parseTimeToMinutes(effectiveStartTime) === null) throw new Error("INVALID_TIME_FORMAT");
  validateMatchDuration(effectiveSportName, effectiveStartTime, effectiveEndTime);
  const effectiveMatchDate = matchDate ?? formatDateOnly(existing[0].match_date);
  const effectiveTimeFlexible = timeFlexible ?? existing[0].time_flexible;
  const [effectiveDateStatus] = await sql`
    SELECT (
      ${effectiveMatchDate}::date < (NOW() AT TIME ZONE 'Asia/Kolkata')::date
      OR (
        ${effectiveMatchDate}::date = (NOW() AT TIME ZONE 'Asia/Kolkata')::date
        AND (${effectiveTimeFlexible}::boolean OR ${effectiveStartTime}::time <= (NOW() AT TIME ZONE 'Asia/Kolkata')::time)
      )
    ) AS has_started
  `;
  if (effectiveDateStatus?.has_started) throw new Error("MATCH_ALREADY_STARTED");

  const rows = await sql`
    UPDATE matches SET
      title         = COALESCE(${title?.trim() ?? null}, title),
      sport_id      = COALESCE(${sportName !== undefined ? sportId : null}, sport_id),
      match_type    = COALESCE(${matchType ?? null},    match_type),
      match_date    = COALESCE(${matchDate ?? null},    match_date),
      start_time    = COALESCE(${startTime ?? null},    start_time),
      end_time      = CASE WHEN ${endTime !== undefined} THEN ${endTime || null} ELSE end_time END,
      time_flexible = COALESCE(${timeFlexible ?? null}, time_flexible),
      max_players   = COALESCE(${maxPlayers ?? null},   max_players),
      skill_level   = COALESCE(${skillLevel ?? null},   skill_level),
      deposit_amount = COALESCE(${depositAmount ?? null}, deposit_amount),
      visibility    = COALESCE(${visibility ?? null},   visibility),
      location_text = COALESCE(${locationText ?? null}, location_text),
      city          = COALESCE(${city?.trim() ?? null},  city),
      latitude      = COALESCE(${latitude ?? null},     latitude),
      longitude     = COALESCE(${longitude ?? null},    longitude),
      group_id      = COALESCE(${groupId ?? null},      group_id),
      venue_id      = COALESCE(${venueId ?? null},      venue_id),
      updated_at    = NOW()
    WHERE id = ${matchId} AND creator_id = ${creatorId} AND status <> 'merged'
      AND (
        ${depositAmount === undefined || depositAmount === null || depositRupeesToPaise(depositAmount) === depositRupeesToPaise(existing[0].deposit_amount)}
        OR (
          NOT EXISTS (
            SELECT 1 FROM match_deposit_payments
            WHERE match_id = ${matchId}
              AND payment_status IN ('creating', 'created', 'paid')
              AND refund_status <> 'refunded'
          )
          AND NOT EXISTS (
            SELECT 1 FROM match_join_requests
            WHERE match_id = ${matchId} AND status IN ('pending', 'accepted', 'bench_invited')
          )
        )
      )
    RETURNING *
  `;

  if (!rows[0] && depositAmount !== undefined && depositAmount !== null) throw new Error("MATCH_PRICE_LOCKED");
  if (!rows[0]) return null;

  const prior = existing[0];
  const changedFields = [];
  const markChanged = (field, changed) => { if (changed) changedFields.push(field); };
  markChanged("title", title !== undefined && title.trim() !== prior.title);
  markChanged("sport", sportName !== undefined && String(sportId) !== String(prior.sport_id));
  markChanged("matchType", matchType !== undefined && matchType !== prior.match_type);
  markChanged("matchDate", matchDate !== undefined && matchDate !== formatDateOnly(prior.match_date));
  markChanged("startTime", startTime !== undefined && startTime.slice(0, 5) !== String(prior.start_time ?? "").slice(0, 5));
  markChanged("endTime", endTime !== undefined && (endTime ? endTime.slice(0, 5) : null) !== (prior.end_time ? String(prior.end_time).slice(0, 5) : null));
  markChanged("timeFlexible", timeFlexible !== undefined && timeFlexible !== prior.time_flexible);
  markChanged("skillLevel", skillLevel !== undefined && skillLevel !== prior.skill_level);
  markChanged("depositAmount", depositAmount !== undefined && depositAmount !== null && depositRupeesToPaise(depositAmount) !== depositRupeesToPaise(prior.deposit_amount));
  markChanged("maxPlayers", maxPlayers !== undefined && Number(maxPlayers) !== Number(prior.max_players));
  markChanged("visibility", visibility !== undefined && visibility !== prior.visibility);
  markChanged("locationText", locationText !== undefined && locationText.trim() !== (prior.location_text ?? ""));
  markChanged("city", city !== undefined && city.trim() !== (prior.city ?? ""));
  markChanged("venue", venueId !== undefined && Number(venueId) !== Number(prior.venue_id));
  markChanged("location", (latitude !== undefined && Number(latitude) !== Number(prior.latitude)) || (longitude !== undefined && Number(longitude) !== Number(prior.longitude)));
  markChanged("group", groupId !== undefined && groupId !== prior.group_id);
  return { match: formatMatch(rows[0]), changedFields };
};

export const getAcceptedMatchPlayerIds = async (matchId) => {
  const rows = await sql`
    SELECT requester_id FROM match_join_requests WHERE match_id = ${matchId} AND status = 'accepted'
  `;
  return rows.map((row) => row.requester_id);
};

/**
 * Cancel a match (creator-only).
 * Returns the list of accepted requester IDs for notification purposes.
 */
export const cancelMatch = async (matchId, creatorId) => {
  const existing = await sql`
    SELECT id, status, merged_into_match_id FROM matches
    WHERE id = ${matchId} AND creator_id = ${creatorId}
    LIMIT 1
  `;
  if (existing.length === 0) return { error: "NOT_FOUND" };
  if (existing[0].status === "merged") return { error: "MATCH_ALREADY_MERGED", canonicalMatchId: existing[0].merged_into_match_id };
  if (existing[0].status === "cancelled") return { error: "ALREADY_CANCELLED" };

  const cancelledRows = await sql`
    UPDATE matches SET status = 'cancelled', updated_at = NOW()
    WHERE id = ${matchId} AND status <> 'merged'
    RETURNING id
  `;
  if (!cancelledRows.length) return { error: "MATCH_ALREADY_MERGED", canonicalMatchId: existing[0].merged_into_match_id };

  // Get accepted players for notifications
  const acceptedPlayers = await sql`
    SELECT requester_id FROM match_join_requests
    WHERE match_id = ${matchId} AND status = 'accepted'
  `;

  return {
    success: true,
    acceptedPlayerIds: acceptedPlayers.map((r) => r.requester_id),
  };
};

/**
 * Create a join request (swipe right).
 * First 2 requests per week are free. After that, a paid ₹30
 * commitment deposit is required.
 */
export const createJoinRequest = async (matchId, requesterId) => {
  const matchRows = await sql`
    SELECT id, creator_id, status, current_players, max_players, title, sport_id,
           deposit_amount, visibility, group_id
    FROM matches
    WHERE id = ${matchId}
    LIMIT 1
  `;

  if (matchRows.length === 0) throw new Error("MATCH_NOT_FOUND");

  const match = matchRows[0];

  if (match.creator_id === requesterId) {
    throw new Error("CANNOT_JOIN_OWN_MATCH");
  }

  if (match.status !== "open") {
    throw new Error("MATCH_NOT_OPEN");
  }

  if (Number(match.current_players) >= Number(match.max_players)) {
    throw new Error("MATCH_FULL");
  }

  const existingRequestRows = await sql`
    SELECT id FROM match_join_requests
    WHERE match_id = ${matchId} AND requester_id = ${requesterId}
    LIMIT 1
  `;
  if (existingRequestRows.length) throw new Error("ALREADY_REQUESTED");
  if (match.visibility === "group_only") {
    const membershipRows = await sql`
      SELECT 1 FROM group_members
      WHERE group_id = ${match.group_id} AND user_id = ${requesterId}::uuid
      LIMIT 1
    `;
    if (!membershipRows.length) throw new Error("NOT_GROUP_MEMBER");
  }

  const organizerDepositPaise = depositRupeesToPaise(match.deposit_amount);
  if (organizerDepositPaise > 0) {
    const paidDeposits = await sql`
      SELECT id, amount_paise, payment_status, join_request_id
      FROM match_deposit_payments
      WHERE match_id = ${matchId} AND user_id = ${requesterId}
      LIMIT 1
    `;
    const paidDeposit = paidDeposits[0];
    if (paidDeposit?.payment_status === "paid" && Number(paidDeposit.amount_paise) !== organizerDepositPaise) {
      throw new Error("ORGANIZER_DEPOSIT_AMOUNT_CHANGED");
    }
    if (
      paidDeposit?.payment_status !== "paid" ||
      Number(paidDeposit.amount_paise) !== organizerDepositPaise ||
      paidDeposit.join_request_id
    ) {
      throw new Error("ORGANIZER_DEPOSIT_REQUIRED");
    }
  }

  // Serialize quota checks by requester. The count and insert run as later
  // statements in the same transaction, so each waiter sees the committed
  // request count before deciding whether another free request is available.
  const [lockedUsers, lockedMatches, operationRows] = await sql.transaction([
    sql`SELECT id FROM users WHERE id = ${requesterId}::uuid FOR UPDATE`,
    sql`SELECT id, status, current_players, max_players FROM matches WHERE id = ${matchId} FOR UPDATE`,
    sql`
      WITH existing_req AS (
        SELECT id
        FROM match_join_requests
        WHERE match_id = ${matchId}
          AND requester_id = ${requesterId}
        LIMIT 1
      ),
      usage AS (
        SELECT COUNT(*)::int AS used
        FROM match_join_requests
        WHERE requester_id = ${requesterId}
          AND status IN ('pending', 'accepted')
          AND created_at >= (
            date_trunc('week', NOW() AT TIME ZONE 'Asia/Kolkata')
            AT TIME ZONE 'Asia/Kolkata'
          )
          AND created_at < (
            (date_trunc('week', NOW() AT TIME ZONE 'Asia/Kolkata') + INTERVAL '1 week')
            AT TIME ZONE 'Asia/Kolkata'
          )
      ),
      eligible_payment AS (
        SELECT id
        FROM match_commitment_payments
        WHERE match_id = ${matchId}
          AND user_id = ${requesterId}
          AND payment_status = 'paid'
          AND join_request_id IS NULL
          AND ${organizerDepositPaise} > 0
          AND (SELECT used FROM usage) >= 2
        ORDER BY created_at ASC
        LIMIT 1
        FOR UPDATE
      ),
      eligible_organizer_deposit AS (
        SELECT id
        FROM match_deposit_payments
        WHERE match_id = ${matchId}
          AND user_id = ${requesterId}
          AND payment_status = 'paid'
          AND join_request_id IS NULL
          AND amount_paise = ${organizerDepositPaise}
          AND ${organizerDepositPaise} > 0
        LIMIT 1
        FOR UPDATE
      ),
      inserted AS (
        INSERT INTO match_join_requests (match_id, requester_id)
        SELECT ${matchId}, ${requesterId}
        FROM usage
        WHERE NOT EXISTS (SELECT 1 FROM existing_req)
          AND (
            ${organizerDepositPaise} = 0 OR EXISTS (SELECT 1 FROM eligible_organizer_deposit)
          )
          AND (
            ${match.visibility !== "group_only"} OR EXISTS (
              SELECT 1 FROM group_members
              WHERE group_id = ${match.group_id} AND user_id = ${requesterId}::uuid
            )
          )
          -- Organizer-free matches are a direct join path and never use the
          -- separate weekly commitment quota/payment.
          AND (
            ${organizerDepositPaise} = 0
            OR usage.used < 2
            OR EXISTS (SELECT 1 FROM eligible_payment)
          )
        RETURNING *
      ),
      linked_payment AS (
        UPDATE match_commitment_payments payment
        SET join_request_id = inserted.id,
            updated_at = NOW()
        FROM inserted, eligible_payment
        WHERE payment.id = eligible_payment.id
          AND payment.payment_status = 'paid'
          AND payment.join_request_id IS NULL
        RETURNING payment.id
      ),
      linked_organizer_deposit AS (
        UPDATE match_deposit_payments payment
        SET join_request_id = inserted.id, updated_at = NOW()
        FROM inserted, eligible_organizer_deposit
        WHERE payment.id = eligible_organizer_deposit.id
          AND payment.payment_status = 'paid'
          AND payment.join_request_id IS NULL
        RETURNING payment.id
      )
      SELECT usage.used AS free_joins_used,
             existing_req.id AS existing_request_id,
             inserted.*,
             linked_payment.id AS paid_payment_id
      FROM usage
      LEFT JOIN existing_req ON TRUE
      LEFT JOIN inserted ON TRUE
      LEFT JOIN linked_payment ON TRUE
    `,
  ]);

  if (lockedUsers.length === 0) throw new Error("USER_NOT_FOUND");
  if (lockedMatches.length === 0) throw new Error("MATCH_NOT_FOUND");
  if (lockedMatches[0].status !== "open") throw new Error("MATCH_NOT_OPEN");
  if (Number(lockedMatches[0].current_players) >= Number(lockedMatches[0].max_players)) {
    throw new Error("MATCH_FULL");
  }

  const operation = operationRows[0];
  if (operation?.existing_request_id) throw new Error("ALREADY_REQUESTED");
  if (!operation?.id) {
    if (match.visibility === "group_only") {
      const [membership] = await sql`SELECT 1 FROM group_members WHERE group_id = ${match.group_id} AND user_id = ${requesterId}::uuid LIMIT 1`;
      if (!membership) throw new Error("NOT_GROUP_MEMBER");
    }
    if (Number(operation?.free_joins_used) >= 2) {
      throw new Error("COMMITMENT_DEPOSIT_REQUIRED");
    }
    throw new Error("JOIN_REQUEST_FAILED");
  }

  const joinRequest = operation;
  const freeJoinsUsed = Number(operation.free_joins_used || 0);

  const sportRows = await sql`
    SELECT name
    FROM sports
    WHERE id = ${match.sport_id}
    LIMIT 1
  `;

  return {
    joinRequest: formatJoinRequest(joinRequest),
    matchCreatorId: match.creator_id,
    matchTitle: match.title,
    sportName: sportRows[0]?.name,
    depositPaid: Boolean(operation.paid_payment_id),
    freeJoinsUsed: freeJoinsUsed < 2 ? freeJoinsUsed + 1 : freeJoinsUsed,
  };
};
/**
 * Respond to a join request (accept/reject). Creator-only.
 * If accepted: increments current_players. If match becomes full, sets status = 'full'.
 */
export const respondToJoinRequest = async (requestId, creatorId, action) => {
  if (!["accept", "reject"].includes(action)) throw new Error("INVALID_ACTION");

  // Get join request with match info
  const reqRows = await sql`
    SELECT jr.*, m.creator_id AS match_creator_id, m.current_players, m.max_players,
           m.title AS match_title, m.id AS match_id
    FROM match_join_requests jr
    JOIN matches m ON m.id = jr.match_id
    WHERE jr.id = ${requestId}
    LIMIT 1
  `;
  if (reqRows.length === 0) throw new Error("REQUEST_NOT_FOUND");

  const req = reqRows[0];
  if (req.match_creator_id !== creatorId) throw new Error("NOT_MATCH_CREATOR");
  if (req.status !== "pending") throw new Error("REQUEST_ALREADY_HANDLED");

  const newStatus = action === "accept" ? "accepted" : "rejected";

  let matchFull = false;

  if (action === "accept") {
    // Serialize accept/reject transitions by locking the match first. The
    // request must still be pending inside the same transaction before the
    // roster count can be incremented.
    const [lockedMatch, guardRows] = await sql.transaction([
      sql`SELECT id FROM matches WHERE id = ${req.match_id} AND creator_id = ${creatorId} FOR UPDATE`,
      sql`
      WITH pending_request AS MATERIALIZED (
        SELECT id, requester_id
        FROM match_join_requests
        WHERE id = ${requestId} AND match_id = ${req.match_id} AND status = 'pending'
      ),
      guarded_match AS (
        UPDATE matches SET
          current_players = current_players + 1,
          status = CASE WHEN current_players + 1 >= max_players THEN 'full' ELSE 'open' END,
          updated_at = NOW()
        WHERE id = ${req.match_id} AND status = 'open' AND current_players < max_players
          AND EXISTS (SELECT 1 FROM pending_request)
        RETURNING current_players, max_players
      ),
      updated_request AS (
        UPDATE match_join_requests SET status = 'accepted', updated_at = NOW()
        WHERE id = ${requestId} AND status = 'pending' AND EXISTS (SELECT 1 FROM guarded_match)
        RETURNING requester_id
      ),
      match_conv AS (
        SELECT id FROM conversations WHERE match_id = ${req.match_id} LIMIT 1
      ),
      inserted_participant AS (
        INSERT INTO conversation_participants (conversation_id, user_id)
        SELECT mc.id, ur.requester_id
        FROM match_conv mc
        CROSS JOIN updated_request ur
        ON CONFLICT DO NOTHING
      )
      SELECT guarded_match.current_players, guarded_match.max_players,
             updated_request.requester_id
      FROM guarded_match
      JOIN updated_request ON TRUE
    `,
    ]);

    if (!lockedMatch.length) throw new Error("NOT_MATCH_CREATOR");
    if (guardRows.length === 0) {
      const [currentMatch] = await sql`SELECT status FROM matches WHERE id = ${req.match_id} LIMIT 1`;
      if (currentMatch?.status !== "open") throw new Error("MATCH_NOT_OPEN");
      const [currentRequest] = await sql`SELECT status FROM match_join_requests WHERE id = ${requestId} LIMIT 1`;
      if (currentRequest?.status !== "pending") throw new Error("REQUEST_ALREADY_HANDLED");
      throw new Error("MATCH_FULL");
    }
    matchFull = guardRows[0].current_players >= guardRows[0].max_players;
  } else {
    const [lockedMatch, changed] = await sql.transaction([
      sql`SELECT id FROM matches WHERE id = ${req.match_id} AND creator_id = ${creatorId} FOR UPDATE`,
      sql`
        UPDATE match_join_requests SET status = ${newStatus}, updated_at = NOW()
        WHERE id = ${requestId} AND match_id = ${req.match_id} AND status = 'pending'
        RETURNING id
      `,
    ]);
    if (!lockedMatch.length) throw new Error("NOT_MATCH_CREATOR");
    if (!changed.length) throw new Error("REQUEST_ALREADY_HANDLED");
  }

  // Get sport name for notification
  const sportRows = await sql`
    SELECT s.name FROM matches m JOIN sports s ON s.id = m.sport_id WHERE m.id = ${req.match_id} LIMIT 1
  `;

  return {
    joinRequest: {
      id: req.id,
      matchId: req.match_id,
      requesterId: req.requester_id,
      status: newStatus,
    },
    matchTitle: req.match_title,
    sportName: sportRows[0]?.name,
    matchFull,
    matchId: req.match_id,
    requesterId: req.requester_id,
    creatorId,
  };
};

/** Organizer removes an accepted participant from the active roster without deleting their history. */
export const moveMatchPlayerToBench = async (matchId, creatorId, userId) => {
  const rows = await sql`
    WITH eligible_match AS MATERIALIZED (
      SELECT id FROM matches WHERE id = ${matchId} AND creator_id = ${creatorId}
        AND status IN ('open', 'full') AND current_players > 0 FOR UPDATE
    ), changed_request AS (
      UPDATE match_join_requests SET status = 'benched', updated_at = NOW()
      WHERE match_id = ${matchId} AND requester_id = ${userId} AND status = 'accepted'
        AND EXISTS (SELECT 1 FROM eligible_match) RETURNING id, match_id, requester_id
    ), changed_match AS (
      UPDATE matches SET current_players = current_players - 1, status = 'open', updated_at = NOW()
      WHERE id = ${matchId} AND EXISTS (SELECT 1 FROM changed_request) RETURNING id
    ), removed_chat AS (
      DELETE FROM conversation_participants cp USING conversations c, changed_match cm
      WHERE c.match_id = cm.id AND cp.conversation_id = c.id AND cp.user_id = ${userId} RETURNING cp.user_id
    ) SELECT requester_id, id AS request_id FROM changed_request
  `;
  if (!rows.length) throw new Error("BENCH_ACTION_NOT_ALLOWED");
  return { matchId, userId, joinRequestId: rows[0].request_id };
};

/** Invite a pending applicant as a replacement; invitations do not reserve a slot. */
export const inviteMatchBenchPlayer = async (matchId, creatorId, userId) => {
  const rows = await sql`
    UPDATE match_join_requests jr SET status = 'bench_invited', updated_at = NOW()
    FROM matches m
    WHERE m.id = ${matchId} AND m.creator_id = ${creatorId} AND m.status = 'open'
      AND m.current_players < m.max_players AND jr.match_id = m.id
      AND jr.requester_id = ${userId} AND jr.status = 'pending'
    RETURNING jr.match_id, jr.requester_id, m.title AS match_title
  `;
  if (!rows.length) throw new Error("BENCH_INVITATION_NOT_ALLOWED");
  return { matchId, userId, matchTitle: rows[0].match_title };
};

/** Invited player accepts/rejects; acceptance is capacity guarded and joins the match chat. */
export const respondToBenchInvitation = async (matchId, userId, action) => {
  if (!["accept", "reject"].includes(action)) throw new Error("INVALID_ACTION");
  if (action === "reject") {
    const rows = await sql`
      WITH changed AS (
        UPDATE match_join_requests SET status = 'rejected', updated_at = NOW()
        WHERE match_id = ${matchId} AND requester_id = ${userId} AND status = 'bench_invited'
        RETURNING match_id
      ) SELECT m.creator_id, m.title FROM matches m JOIN changed c ON c.match_id = m.id
    `;
    if (!rows.length) throw new Error("BENCH_INVITATION_NOT_FOUND");
    return { accepted: false, matchId, userId, creatorId: rows[0].creator_id, matchTitle: rows[0].title };
  }
  const rows = await sql`
    WITH eligible_match AS MATERIALIZED (
      SELECT id, title, creator_id FROM matches WHERE id = ${matchId}
        AND status = 'open' AND current_players < max_players FOR UPDATE
    ), changed_request AS (
      UPDATE match_join_requests SET status = 'accepted', updated_at = NOW()
      WHERE match_id = ${matchId} AND requester_id = ${userId} AND status = 'bench_invited'
        AND EXISTS (SELECT 1 FROM eligible_match) RETURNING match_id, requester_id
    ), changed_match AS (
      UPDATE matches m SET current_players = current_players + 1,
        status = CASE WHEN current_players + 1 >= max_players THEN 'full' ELSE 'open' END, updated_at = NOW()
      WHERE m.id = ${matchId} AND EXISTS (SELECT 1 FROM changed_request)
      RETURNING m.id, m.title, m.creator_id, m.current_players, m.max_players
    ), added_chat AS (
      INSERT INTO conversation_participants (conversation_id, user_id)
      SELECT c.id, cr.requester_id FROM conversations c JOIN changed_request cr ON c.match_id = cr.match_id
      ON CONFLICT DO NOTHING RETURNING user_id
    ) SELECT cm.id AS match_id, cm.title AS match_title, cm.creator_id,
      (cm.current_players >= cm.max_players) AS match_full
    FROM changed_match cm
  `;
  if (!rows.length) throw new Error("MATCH_FULL_OR_BENCH_INVITATION_NOT_FOUND");
  return { accepted: true, matchId, userId, matchTitle: rows[0].match_title, creatorId: rows[0].creator_id, matchFull: rows[0].match_full };
};

/**
 * Get all join requests for a match (creator-only).
 */
export const getJoinRequestsForMatch = async (matchId, creatorId) => {
  // Verify ownership
  const matchRows = await sql`
    SELECT id FROM matches WHERE id = ${matchId} AND creator_id = ${creatorId} LIMIT 1
  `;
  if (matchRows.length === 0) return null;

  const rows = await sql`
    SELECT
      jr.*,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS requester_display_name,
      u.photo_url AS requester_photo_url,
      p.skill_level AS requester_skill_level
    FROM match_join_requests jr
    JOIN users u ON u.id = jr.requester_id
    LEFT JOIN profiles p ON p.user_id = jr.requester_id
    WHERE jr.match_id = ${matchId}
    ORDER BY jr.created_at DESC
  `;

  return rows.map((r) => ({
    ...formatJoinRequest(r),
    requester: {
      id: r.requester_id,
      displayName: r.requester_display_name,
      photoUrl: r.requester_photo_url,
      skillLevel: r.requester_skill_level,
    },
  }));
};

const ATTENDANCE_STATUSES = ["attended", "no_show", "late_cancel"];

// Per-record attendance score (product rule — do not change without a
// product decision): attended=100, late_cancel=50, no_show=0. A user's
// reliability_score is the plain average of this across every finalized
// match_attendance row they have, project-wide (not per-match/per-sport).
const ATTENDANCE_SCORE_SQL = sql`
  CASE status
    WHEN 'attended' THEN 100
    WHEN 'late_cancel' THEN 50
    WHEN 'no_show' THEN 0
  END
`;

/**
 * Recompute and persist a user's reliability_score from their current
 * match_attendance records (average of ATTENDANCE_SCORE_SQL across every
 * row for that user; 0 if they have none — unmarked participants never
 * have a match_attendance row at all, so they're naturally excluded).
 * profiles.reliability_score is NUMERIC(5,2) — rounded to 2 decimals here
 * to match, not left for Postgres's implicit cast to silently truncate.
 *
 * Upserts (INSERT ... ON CONFLICT (user_id)) because a profiles row isn't
 * guaranteed to exist yet for every user (see getFullProfile's LEFT JOIN)
 * — a plain UPDATE would silently no-op for a user who hasn't completed
 * onboarding.
 *
 * Returns a lazy sql`...` query object, NOT a Promise — callers append it
 * to a sql.transaction([...]) array (see recordMatchAttendance) so the
 * attendance write and the reliability recompute commit atomically and the
 * recompute sees the just-written rows (same transaction, sequential).
 */
const buildReliabilityRecalcQuery = (userId) => sql`
  INSERT INTO profiles (user_id, reliability_score, updated_at)
  VALUES (
    ${userId},
    COALESCE(
      (SELECT ROUND(AVG(${ATTENDANCE_SCORE_SQL}), 2) FROM match_attendance WHERE user_id = ${userId}),
      0
    ),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    reliability_score = EXCLUDED.reliability_score,
    updated_at = NOW()
  RETURNING reliability_score
`;

/**
 * The set of user ids who are genuine participants in a match: the creator,
 * plus every requester with an accepted match_join_requests row. This is
 * the single source of truth for "who can receive an attendance record" —
 * used by both getMatchAttendance (to build the full participant list,
 * including those never yet marked) and recordMatchAttendance (to validate
 * every submitted user id before writing anything).
 */
const getMatchParticipantIds = async (matchId) => {
  const rows = await sql`
    SELECT m.creator_id AS user_id FROM matches m WHERE m.id = ${matchId}
    UNION
    SELECT jr.requester_id AS user_id FROM match_join_requests jr
    WHERE jr.match_id = ${matchId} AND jr.status = 'accepted'
  `;
  return new Set(rows.map((r) => r.user_id));
};

/**
 * Get the full attendance sheet for a match (creator-only): every genuine
 * participant (creator + accepted joiners), each with their current
 * attendance status if the creator has already recorded one, or null if
 * not yet marked. Returns null if the match doesn't exist or the caller
 * isn't its creator — same "not found or not yours" convention as
 * getJoinRequestsForMatch, no separate 403.
 */
export const getMatchAttendance = async (matchId, creatorId) => {
  const matchRows = await sql`
    SELECT id FROM matches WHERE id = ${matchId} AND creator_id = ${creatorId} LIMIT 1
  `;
  if (matchRows.length === 0) return null;

  const rows = await sql`
    SELECT
      p.user_id,
      COALESCE(NULLIF(TRIM(COALESCE(prof.first_name, '') || ' ' || COALESCE(prof.last_name, '')), ''), u.display_name) AS display_name,
      u.photo_url,
      (p.user_id = m.creator_id) AS is_creator,
      ma.status,
      ma.marked_at,
      ma.marked_by
    FROM matches m
    CROSS JOIN LATERAL (
      SELECT m.creator_id AS user_id
      UNION
      SELECT jr.requester_id AS user_id FROM match_join_requests jr
      WHERE jr.match_id = m.id AND jr.status = 'accepted'
    ) p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN profiles prof ON prof.user_id = p.user_id
    LEFT JOIN match_attendance ma ON ma.match_id = m.id AND ma.user_id = p.user_id
    WHERE m.id = ${matchId}
    ORDER BY is_creator DESC, display_name ASC
  `;

  return rows.map((r) => ({
    userId: r.user_id,
    displayName: r.display_name,
    photoUrl: r.photo_url,
    isCreator: r.is_creator,
    status: r.status ?? null,
    markedAt: r.marked_at ?? null,
    markedBy: r.marked_by ?? null,
  }));
};

/**
 * Record attendance for one or more participants of a match (creator-only).
 * `attendance` is an array of { userId, status }. Every entry is validated
 * — status must be one of ATTENDANCE_STATUSES, and userId must be a
 * genuine participant (creator or accepted joiner) — BEFORE anything is
 * written, so a single invalid entry rejects the whole submission rather
 * than partially applying it. The actual writes then run inside one
 * sql.transaction so they're atomic as well (all rows land or none do).
 *
 * Upserts on the (match_id, user_id) unique constraint — safe to call
 * repeatedly / to correct a previous mark, never silently accepting a
 * participant who was never validated.
 *
 * Throws: MATCH_NOT_FOUND_OR_NOT_CREATOR, EMPTY_ATTENDANCE,
 * INVALID_STATUS, INVALID_PARTICIPANT (the last two carry .detail with the
 * offending entry, for a precise 400 message).
 */
export const recordMatchAttendance = async (matchId, creatorId, attendance) => {
  const matchRows = await sql`
    SELECT id, status FROM matches WHERE id = ${matchId} AND creator_id = ${creatorId} LIMIT 1
  `;
  if (matchRows.length === 0) throw new Error("MATCH_NOT_FOUND_OR_NOT_CREATOR");
  if (matchRows[0].status === "merged") throw new Error("MATCH_ALREADY_MERGED");
  if (matchRows[0].status === "cancelled") throw new Error("MATCH_CANCELLED");

  if (!Array.isArray(attendance) || attendance.length === 0) {
    throw new Error("EMPTY_ATTENDANCE");
  }

  const participantIds = await getMatchParticipantIds(matchId);

  for (const entry of attendance) {
    if (!ATTENDANCE_STATUSES.includes(entry?.status)) {
      const err = new Error("INVALID_STATUS");
      err.detail = entry;
      throw err;
    }
    if (!entry?.userId || !participantIds.has(entry.userId)) {
      // Covers: pending/rejected requesters, and any unrelated user —
      // neither is in participantIds, which only contains the creator and
      // ACCEPTED requesters.
      const err = new Error("INVALID_PARTICIPANT");
      err.detail = entry;
      throw err;
    }
  }

  const attendanceQueries = attendance.map(
    (entry) => sql`
      INSERT INTO match_attendance (match_id, user_id, status, marked_by, marked_at, updated_at)
      VALUES (${matchId}, ${entry.userId}, ${entry.status}, ${creatorId}, NOW(), NOW())
      ON CONFLICT (match_id, user_id) DO UPDATE SET
        status = EXCLUDED.status,
        marked_by = EXCLUDED.marked_by,
        marked_at = NOW(),
        updated_at = NOW()
      RETURNING user_id, status, marked_at, marked_by
    `,
  );

  // One recalc per distinct affected user (not per attendance entry — a
  // batch can mark the same user only once since userId+status pairs come
  // from a plain array, but this stays correct even if that ever changes).
  // Appended after the attendance upserts in the SAME transaction, so each
  // recalc's average sees this call's just-written rows.
  const affectedUserIds = [...new Set(attendance.map((entry) => entry.userId))];
  const reliabilityQueries = affectedUserIds.map((userId) => buildReliabilityRecalcQuery(userId));

  const results = await sql.transaction([...attendanceQueries, ...reliabilityQueries]);
  const attendanceResults = results.slice(0, attendanceQueries.length);

  return attendanceResults.flat().map((r) => ({
    userId: r.user_id,
    status: r.status,
    markedAt: r.marked_at,
    markedBy: r.marked_by,
  }));
};

// ─── Match MVP (Player Recognition) ────────────────────────────────────────
// Creator-chosen, one MVP per match, no voting (Phase 6D-6). Deliberately
// does NOT affect reliability_score, attendance, skill (global or
// per-sport), matches_played, groups, Discover, or matching — this section
// only ever reads/writes match_mvp_awards.

/**
 * Get the current MVP for a match, with enough display data for the mobile
 * UI (display name, photo — same name-fallback convention as
 * getMatchById's creator/getMatchAttendance's participants). No creator
 * restriction — an MVP is a visible fact about a match's outcome, not
 * creator-private data like the attendance sheet. Throws MATCH_NOT_FOUND if
 * the match itself doesn't exist; returns null (not an error) if the match
 * exists but has no MVP yet.
 */
export const getMatchMvp = async (matchId) => {
  const matchRows = await sql`SELECT id FROM matches WHERE id = ${matchId} LIMIT 1`;
  if (matchRows.length === 0) throw new Error("MATCH_NOT_FOUND");

  const rows = await sql`
    SELECT
      a.user_id,
      a.awarded_by,
      a.created_at,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS display_name,
      u.photo_url
    FROM match_mvp_awards a
    JOIN users u ON u.id = a.user_id
    LEFT JOIN profiles p ON p.user_id = a.user_id
    WHERE a.match_id = ${matchId}
    LIMIT 1
  `;
  if (rows.length === 0) return null;

  const r = rows[0];
  return {
    userId: r.user_id,
    displayName: r.display_name,
    photoUrl: r.photo_url,
    awardedBy: r.awarded_by,
    createdAt: r.created_at,
  };
};

/**
 * Set (or change) a match's MVP — creator-only. Every eligibility rule is
 * enforced here, server-side, before anything is written:
 *   - MATCH_NOT_FOUND_OR_NOT_CREATOR: match doesn't exist, or caller isn't
 *     its creator (same "not found or not yours" shape as every other
 *     creator-scoped match mutation in this file).
 *   - MATCH_CANCELLED: matches.status = 'cancelled'.
 *   - MATCH_NOT_PAST: match_date/start_time hasn't passed yet (business
 *     time, Asia/Kolkata) — same comparison already used by
 *     getMatchesPlayedCount/queryMatchesPreview, not a new completion
 *     concept (this project has no reliable matches.status='completed'
 *     signal — see the 6D-6 analysis).
 *   - MVP_CANNOT_BE_CREATOR: the creator can't award themselves.
 *   - MVP_NOT_PARTICIPANT: selected user isn't the creator or an accepted
 *     joiner (getMatchParticipantIds — same source of truth attendance
 *     validation already uses).
 *   - MVP_NO_ATTENDANCE_RECORD / MVP_NO_SHOW / MVP_LATE_CANCEL: the
 *     selected user's own match_attendance row (not just "some attendance
 *     exists for this match") must be exactly 'attended'.
 *
 * The write itself is a single INSERT ... ON CONFLICT (match_id) DO UPDATE
 * — one atomic statement (never a DELETE-then-INSERT), safe to call
 * repeatedly to change the MVP; UNIQUE(match_id) is the final DB-level
 * guarantee behind it.
 */
export const setMatchMvp = async (matchId, creatorId, mvpUserId) => {
  const matchRows = await sql`
    SELECT
      id,
      status,
      (
        match_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
        OR (
          match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
          AND start_time <= (NOW() AT TIME ZONE ${BUSINESS_TZ})::time
        )
      ) AS is_past
    FROM matches
    WHERE id = ${matchId} AND creator_id = ${creatorId}
    LIMIT 1
  `;
  if (matchRows.length === 0) throw new Error("MATCH_NOT_FOUND_OR_NOT_CREATOR");

  const match = matchRows[0];
  if (match.status === "merged") throw new Error("MATCH_ALREADY_MERGED");
  if (match.status === "cancelled") throw new Error("MATCH_CANCELLED");
  if (!match.is_past) throw new Error("MATCH_NOT_PAST");

  if (mvpUserId === creatorId) throw new Error("MVP_CANNOT_BE_CREATOR");

  const participantIds = await getMatchParticipantIds(matchId);
  if (!participantIds.has(mvpUserId)) throw new Error("MVP_NOT_PARTICIPANT");

  const attendanceRows = await sql`
    SELECT status FROM match_attendance WHERE match_id = ${matchId} AND user_id = ${mvpUserId}
  `;
  const attendanceStatus = attendanceRows[0]?.status ?? null;
  if (attendanceStatus === null) throw new Error("MVP_NO_ATTENDANCE_RECORD");
  if (attendanceStatus === "no_show") throw new Error("MVP_NO_SHOW");
  if (attendanceStatus === "late_cancel") throw new Error("MVP_LATE_CANCEL");

  await sql`
    INSERT INTO match_mvp_awards (match_id, user_id, awarded_by)
    VALUES (${matchId}, ${mvpUserId}, ${creatorId})
    ON CONFLICT (match_id) DO UPDATE SET
      user_id    = EXCLUDED.user_id,
      awarded_by = EXCLUDED.awarded_by,
      updated_at = NOW()
  `;

  return getMatchMvp(matchId);
};

/**
 * Number of MVP awards a user has received, derived live from
 * match_mvp_awards (never a denormalized profiles counter — see the
 * migration's own comment for why).
 */
export const getMvpCount = async (userId) => {
  const rows =
    await sql`SELECT COUNT(*)::int AS count FROM match_mvp_awards WHERE user_id = ${userId}`;
  return rows[0]?.count ?? 0;
};

/**
 * Get all join requests sent by a user.
 */
export const getMyJoinRequests = async (userId) => {
  const rows = await sql`
    SELECT
      jr.*,
      m.title AS match_title,
      m.match_date,
      m.start_time,
      m.end_time,
      m.status AS match_status,
      s.name AS sport_name
    FROM match_join_requests jr
    JOIN matches m ON m.id = jr.match_id
    JOIN sports s ON s.id = m.sport_id
    WHERE jr.requester_id = ${userId}
    ORDER BY jr.created_at DESC
  `;

  return rows.map((r) => ({
    ...formatJoinRequest(r),
    match: {
      id: r.match_id,
      title: r.match_title,
      matchDate: formatDateOnly(r.match_date),
      startTime: r.start_time,
      endTime: r.end_time,
      status: r.match_status,
      sport: r.sport_name,
    },
  }));
};

/**
 * Get ALL incoming join requests across all matches the user created.
 * Used by the "My Connections" screen to show received requests in one list.
 */
export const getAllIncomingJoinRequests = async (userId) => {
  const rows = await sql`
    SELECT
      jr.*,
      m.title AS match_title,
      m.match_date,
      m.start_time,
      m.end_time,
      m.status AS match_status,
      s.name AS sport_name,
      COALESCE(NULLIF(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), ''), u.display_name) AS requester_display_name,
      u.photo_url AS requester_photo_url,
      p.skill_level AS requester_skill_level
    FROM match_join_requests jr
    JOIN matches m ON m.id = jr.match_id
    JOIN sports s ON s.id = m.sport_id
    JOIN users u ON u.id = jr.requester_id
    LEFT JOIN profiles p ON p.user_id = jr.requester_id
    WHERE m.creator_id = ${userId}
    ORDER BY jr.created_at DESC
  `;

  return rows.map((r) => ({
    ...formatJoinRequest(r),
    match: {
      id: r.match_id,
      title: r.match_title,
      matchDate: formatDateOnly(r.match_date),
      startTime: r.start_time,
      endTime: r.end_time,
      status: r.match_status,
      sport: r.sport_name,
    },
    requester: {
      id: r.requester_id,
      displayName: r.requester_display_name,
      photoUrl: r.requester_photo_url,
      skillLevel: r.requester_skill_level,
    },
  }));
};

/**
 * Dismiss a match from user's feed (swipe left).
 */
export const dismissMatch = async (userId, matchId) => {
  // Verify match exists
  const matchRows = await sql`SELECT id FROM matches WHERE id = ${matchId} LIMIT 1`;
  if (matchRows.length === 0) throw new Error("MATCH_NOT_FOUND");

  const rows = await sql`
    INSERT INTO match_dismissed (user_id, match_id)
    VALUES (${userId}, ${matchId})
    ON CONFLICT (user_id, match_id) DO NOTHING
    RETURNING user_id, match_id, created_at
  `;

  // A conflict means this exact pass was already saved; return the persisted
  // row so the caller can confirm the action is durable in PostgreSQL.
  const [record] = rows.length
    ? rows
    : await sql`
        SELECT user_id, match_id, created_at
        FROM match_dismissed
        WHERE user_id = ${userId} AND match_id = ${matchId}
        LIMIT 1
      `;
  return { dismissed: Boolean(record), record };
};

/**
 * Expire all matches whose date+time have passed.
 * Called by a scheduled job.
 */
export const expireOldMatches = async () => {
  const rows = await sql`
    UPDATE matches
    SET status = 'expired', updated_at = NOW()
    WHERE status IN ('open', 'full')
      AND (
        match_date < (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
        OR (match_date = (NOW() AT TIME ZONE ${BUSINESS_TZ})::date
          AND start_time <= (NOW() AT TIME ZONE ${BUSINESS_TZ})::time)
      )
    RETURNING id
  `;
  return rows.length;
};


// ─── Helpers ──────────────────────────────────────────

/**
 * Normalizes a `matches.match_date` (a plain Postgres DATE — no time, no
 * timezone) to an unambiguous "YYYY-MM-DD" string for the API response.
 *
 * Root-cause fix (debug session, Sept 2026): matchDate was previously
 * returned as-is, which is whatever shape the driver hands back. When that
 * happens to be a JS Date object (node-postgres's own default DATE parser
 * constructs one via `new Date(year, month, day)` — the LOCAL constructor
 * form, using the *server's* runtime timezone), Express's res.json() then
 * calls the Date's toJSON()/toISOString(), producing a full UTC instant
 * string like "2025-09-16T00:00:00.000Z". On mobile, that string was then
 * naively template-concatenated with a bare time ("...T00:00:00.000ZT19:00"
 * — malformed) in isMatchPast(), and separately re-parsed via `new
 * Date(...)` + local getters for display — both timezone-dependent on
 * whatever zone the *device* happens to be set to, neither of which is
 * guaranteed to be Asia/Kolkata. A DATE column has no time-of-day/timezone
 * meaning at all, so the fix is to make the wire format unambiguous at the
 * source: always a plain date-only string, never something that round-trips
 * through toISOString()/UTC.
 *
 * Handles both possible driver shapes defensively (string already, or a
 * Date object) without assuming which this environment's driver returns:
 *   - string: already the intended digits, just take the date part.
 *   - Date object: pg-types' default `date` parser builds it via the local
 *     `new Date(year, month, day)` constructor form, so LOCAL getters (not
 *     UTC ones — those would re-introduce the exact bug this fixes) recover
 *     the original calendar date Postgres actually stored.
 */
const formatDateOnly = (value) => {
  if (value == null) return null;
  if (typeof value === "string") return value.slice(0, 10);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Format a raw match DB row into a camelCase API response object.
 */
const formatMatch = (row) => ({
  id: row.id,
  creatorId: row.creator_id,
  sportId: row.sport_id,
  title: row.title,
  matchType: row.match_type,
  format: row.format ?? null,
  matchDate: formatDateOnly(row.match_date),
  startTime: row.start_time,
  endTime: row.end_time,
  timeFlexible: row.time_flexible ?? false,
  maxPlayers: row.max_players,
  currentPlayers: row.current_players,
  skillLevel: row.skill_level,
  depositAmount: Number(row.deposit_amount),
  visibility: row.visibility,
  locationText: row.location_text,
  city: row.city ?? null,
  latitude: row.latitude,
  longitude: row.longitude,
  groupId: row.group_id,
  venueId: row.venue_id ?? null,
  mergeDepositWarning: row.merge_deposit_warning ?? false,
  mergedIntoMatchId: row.merged_into_match_id ?? null,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/**
 * Format a raw join request DB row into a camelCase API response object.
 */
const formatJoinRequest = (row) => ({
  id: row.id,
  matchId: row.match_id,
  requesterId: row.requester_id,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});
