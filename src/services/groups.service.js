
import { sql } from "../config/db.js";
import { createGroupConversation } from "./chat.service.js";

const DEFAULT_AVATAR_COLOR = "#6366f1";

const resolveSportId = async (sportName) => {
  if (!sportName) return null;
  const rows = await sql`
    SELECT id FROM sports WHERE name = ${sportName} LIMIT 1
  `;
  return rows[0]?.id ?? null;
};

/**
 * True if userA and userB have a Discover connection (either ordering).
 */
export const areConnected = async (userA, userB) => {
  const rows = await sql`
    SELECT 1 FROM player_connections
    WHERE (user1_id = ${userA}::uuid AND user2_id = ${userB}::uuid)
       OR (user1_id = ${userB}::uuid AND user2_id = ${userA}::uuid)
    LIMIT 1
  `;
  return rows.length > 0;
};

/**
 * Create a group. Creator becomes admin member; a linked group chat is created.
 */
export const createGroup = async ({
  creatorId,
  name,
  sportName,
  description,
  avatarColor,
  maxMembers,
}) => {
  const limit = Number(maxMembers);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("INVALID_MAX_MEMBERS");
  }

  const sportId = await resolveSportId(sportName);
  const color = avatarColor || DEFAULT_AVATAR_COLOR;

  const groupRows = await sql`
    INSERT INTO groups (
      name,
      description,
      creator_id,
      sport_id,
      max_members
    )
    VALUES (
      ${name},
      ${description ?? null},
      ${creatorId}::uuid,
      ${sportId},
      ${limit}
    )
    RETURNING id, name, description, max_members
  `;

  const group = groupRows[0];

  await sql`
    INSERT INTO group_members (group_id, user_id, role)
    VALUES (${group.id}::uuid, ${creatorId}::uuid, 'admin')
    ON CONFLICT DO NOTHING
  `;

  const conversationId = await createGroupConversation(
    name,
    color,
    creatorId,
    [],
    group.id
  );

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    sportName: sportName || null,
    memberCount: 1,
    maxMembers: group.max_members,
    role: "admin",
    avatarColor: color,
    conversationId,
  };
};

/**
 * List groups the user belongs to:
 * 1. Squad groups from the groups table.
 * 2. Standalone chat groups created through the chat flow.
 */
export const getMyGroups = async (userId) => {
  const squadRows = await sql`
    SELECT
      g.id,
      g.name,
      g.description,
      g.max_members,
      s.name AS sport_name,
      gm.role AS my_role,
      (
        SELECT COUNT(*)::int
        FROM group_members
        WHERE group_id = g.id
      ) AS member_count,
      conv.id AS conversation_id,
      conv.avatar_color,
      'squad' AS source
    FROM groups g
    JOIN group_members gm
      ON gm.group_id = g.id
     AND gm.user_id = ${userId}::uuid
    LEFT JOIN sports s ON s.id = g.sport_id
    LEFT JOIN LATERAL (
      SELECT id, avatar_color
      FROM conversations
      WHERE group_id = g.id
      ORDER BY created_at ASC
      LIMIT 1
    ) conv ON true
    ORDER BY g.created_at DESC
  `;

  let chatGroupRows = [];

  try {
    chatGroupRows = await sql`
      SELECT
        c.id AS id,
        c.name AS name,
        NULL AS description,
        NULL AS sport_name,
        NULL AS max_members,
        'admin' AS my_role,
        (
          SELECT COUNT(*)::int
          FROM conversation_participants
          WHERE conversation_id = c.id
        ) AS member_count,
        c.id AS conversation_id,
        c.avatar_color,
        'chat' AS source
      FROM conversations c
      WHERE c.type = 'group'
        AND c.match_id IS NULL
        AND c.group_id IS NULL
        AND c.created_by = ${userId}::uuid
      ORDER BY c.created_at DESC
    `;
  } catch {
    // created_by may not exist in older database migrations.
  }

  const squadIds = new Set(squadRows.map((r) => r.id));

  const allRows = [
    ...squadRows,
    ...chatGroupRows.filter((r) => !squadIds.has(r.id)),
  ];

  return allRows.map((r) => ({
    id: r.id,
    name: r.name || "Unnamed Group",
    description: r.description || null,
    sportName: r.sport_name || null,
    memberCount: Number(r.member_count ?? 0),
    maxMembers:
      r.max_members == null ? null : Number(r.max_members),
    role: r.my_role,
    avatarColor: r.avatar_color || DEFAULT_AVATAR_COLOR,
    conversationId: r.conversation_id || null,
    source: r.source,
  }));
};

/**
 * Add targetId to groupId on behalf of requesterId.
 * Throws coded errors; returns { alreadyMember } or { added, group }.
 */
export const addMemberToGroup = async (
  groupId,
  requesterId,
  targetId
) => {
  const groupRows = await sql`
    SELECT id, name, max_members
    FROM groups
    WHERE id = ${groupId}::uuid
    LIMIT 1
  `;

  if (groupRows.length === 0) {
    throw new Error("GROUP_NOT_FOUND");
  }

  const group = groupRows[0];

  if (targetId === requesterId) {
    throw new Error("CANNOT_ADD_SELF");
  }

  const requesterMember = await sql`
    SELECT 1
    FROM group_members
    WHERE group_id = ${groupId}::uuid
      AND user_id = ${requesterId}::uuid
    LIMIT 1
  `;

  if (requesterMember.length === 0) {
    throw new Error("NOT_A_MEMBER");
  }

  const targetUser = await sql`
    SELECT 1 FROM users
    WHERE id = ${targetId}::uuid
    LIMIT 1
  `;

  if (targetUser.length === 0) {
    throw new Error("USER_NOT_FOUND");
  }

  const connected = await areConnected(requesterId, targetId);

  if (!connected) {
    throw new Error("NOT_CONNECTED");
  }

  const existing = await sql`
    SELECT 1
    FROM group_members
    WHERE group_id = ${groupId}::uuid
      AND user_id = ${targetId}::uuid
    LIMIT 1
  `;

  if (existing.length > 0) {
    return { alreadyMember: true };
  }

  const countRows = await sql`
    SELECT COUNT(*)::int AS cnt
    FROM group_members
    WHERE group_id = ${groupId}::uuid
  `;

  const currentCount = Number(countRows[0].cnt);

  if (
    group.max_members != null &&
    currentCount >= Number(group.max_members)
  ) {
    throw new Error("GROUP_FULL");
  }

  await sql`
    INSERT INTO group_members (group_id, user_id, role)
    VALUES (${groupId}::uuid, ${targetId}::uuid, 'member')
    ON CONFLICT DO NOTHING
  `;

  const convRows = await sql`
    SELECT id
    FROM conversations
    WHERE group_id = ${groupId}::uuid
    ORDER BY created_at ASC
    LIMIT 1
  `;

  let conversationId = null;

  if (convRows[0]) {
    conversationId = convRows[0].id;

    await sql`
      INSERT INTO conversation_participants (conversation_id, user_id)
      VALUES (${conversationId}::uuid, ${targetId}::uuid)
      ON CONFLICT DO NOTHING
    `;
  }

  return {
    added: true,
    group: {
      id: group.id,
      name: group.name,
      memberCount: currentCount + 1,
      maxMembers:
        group.max_members == null
          ? null
          : Number(group.max_members),
      conversationId,
    },
  };
};
