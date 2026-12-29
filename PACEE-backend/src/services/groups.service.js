
// import { sql } from "../config/db.js";
// import { createGroupConversation } from "./chat.service.js";

// const DEFAULT_AVATAR_COLOR = "#6366f1";

// const resolveSportId = async (sportName) => {
//   if (!sportName) return null;
//   const rows = await sql`
//     SELECT id FROM sports WHERE name = ${sportName} LIMIT 1
//   `;
//   return rows[0]?.id ?? null;
// };

// /**
//  * True if userA and userB have a Discover connection (either ordering).
//  */
// export const areConnected = async (userA, userB) => {
//   const rows = await sql`
//     SELECT 1 FROM player_connections
//     WHERE (user1_id = ${userA}::uuid AND user2_id = ${userB}::uuid)
//        OR (user1_id = ${userB}::uuid AND user2_id = ${userA}::uuid)
//     LIMIT 1
//   `;
//   return rows.length > 0;
// };

// /**
//  * Create a group. Creator becomes admin member; a linked group chat is created.
//  */
// export const createGroup = async ({
//   creatorId,
//   name,
//   sportName,
//   description,
//   avatarColor,
//   maxMembers,
// }) => {
//   const limit = Number(maxMembers);

//   if (!Number.isInteger(limit) || limit < 1) {
//     throw new Error("INVALID_MAX_MEMBERS");
//   }

//   const sportId = await resolveSportId(sportName);
//   const color = avatarColor || DEFAULT_AVATAR_COLOR;

//   const groupRows = await sql`
//     INSERT INTO groups (
//       name,
//       description,
//       creator_id,
//       sport_id,
//       max_members
//     )
//     VALUES (
//       ${name},
//       ${description ?? null},
//       ${creatorId}::uuid,
//       ${sportId},
//       ${limit}
//     )
//     RETURNING id, name, description, max_members
//   `;

//   const group = groupRows[0];

//   await sql`
//     INSERT INTO group_members (group_id, user_id, role)
//     VALUES (${group.id}::uuid, ${creatorId}::uuid, 'admin')
//     ON CONFLICT DO NOTHING
//   `;

//   const conversationId = await createGroupConversation(
//     name,
//     color,
//     creatorId,
//     [],
//     group.id
//   );

//   return {
//     id: group.id,
//     name: group.name,
//     description: group.description,
//     sportName: sportName || null,
//     memberCount: 1,
//     maxMembers: group.max_members,
//     role: "admin",
//     avatarColor: color,
//     conversationId,
//   };
// };

// /**
//  * List groups the user belongs to:
//  * 1. Squad groups from the groups table.
//  * 2. Standalone chat groups created through the chat flow.
//  */
// export const getMyGroups = async (userId) => {
//   const squadRows = await sql`
//     SELECT
//       g.id,
//       g.name,
//       g.description,
//       g.max_members,
//       s.name AS sport_name,
//       gm.role AS my_role,
//       (
//         SELECT COUNT(*)::int
//         FROM group_members
//         WHERE group_id = g.id
//       ) AS member_count,
//       conv.id AS conversation_id,
//       conv.avatar_color,
//       'squad' AS source
//     FROM groups g
//     JOIN group_members gm
//       ON gm.group_id = g.id
//      AND gm.user_id = ${userId}::uuid
//     LEFT JOIN sports s ON s.id = g.sport_id
//     LEFT JOIN LATERAL (
//       SELECT id, avatar_color
//       FROM conversations
//       WHERE group_id = g.id
//       ORDER BY created_at ASC
//       LIMIT 1
//     ) conv ON true
//     ORDER BY g.created_at DESC
//   `;

//   let chatGroupRows = [];

//   try {
//     chatGroupRows = await sql`
//       SELECT
//         c.id AS id,
//         c.name AS name,
//         NULL AS description,
//         NULL AS sport_name,
//         NULL AS max_members,
//         'admin' AS my_role,
//         (
//           SELECT COUNT(*)::int
//           FROM conversation_participants
//           WHERE conversation_id = c.id
//         ) AS member_count,
//         c.id AS conversation_id,
//         c.avatar_color,
//         'chat' AS source
//       FROM conversations c
//       WHERE c.type = 'group'
//         AND c.match_id IS NULL
//         AND c.group_id IS NULL
//         AND c.created_by = ${userId}::uuid
//       ORDER BY c.created_at DESC
//     `;
//   } catch {
//     // created_by may not exist in older database migrations.
//   }

//   const squadIds = new Set(squadRows.map((r) => r.id));

//   const allRows = [
//     ...squadRows,
//     ...chatGroupRows.filter((r) => !squadIds.has(r.id)),
//   ];

//   return allRows.map((r) => ({
//     id: r.id,
//     name: r.name || "Unnamed Group",
//     description: r.description || null,
//     sportName: r.sport_name || null,
//     memberCount: Number(r.member_count ?? 0),
//     maxMembers:
//       r.max_members == null ? null : Number(r.max_members),
//     role: r.my_role,
//     avatarColor: r.avatar_color || DEFAULT_AVATAR_COLOR,
//     conversationId: r.conversation_id || null,
//     source: r.source,
//   }));
// };

// /**
//  * Add targetId to groupId on behalf of requesterId.
//  * Throws coded errors; returns { alreadyMember } or { added, group }.
//  */
// export const addMemberToGroup = async (groupId, requesterId, targetId) => {
//   if (String(requesterId) === String(targetId)) {
//     throw new Error("CANNOT_ADD_SELF");
//   }

//   return await sql.begin(async (tx) => {
//     // Lock the group row so concurrent additions cannot overfill it.
//     const groupRows = await tx`
//       SELECT id, max_members
//       FROM groups
//       WHERE id = ${groupId}
//       FOR UPDATE
//     `;

//     if (!groupRows.length) {
//       throw new Error("GROUP_NOT_FOUND");
//     }

//     const group = groupRows[0];

//     // Only existing members can add someone.
//     const requesterRows = await tx`
//       SELECT 1
//       FROM group_members
//       WHERE group_id = ${groupId}
//         AND user_id = ${requesterId}
//       LIMIT 1
//     `;

//     if (!requesterRows.length) {
//       throw new Error("NOT_GROUP_MEMBER");
//     }

//     // The target must be a real user.
//     const targetRows = await tx`
//       SELECT id
//       FROM users
//       WHERE id = ${targetId}
//       LIMIT 1
//     `;

//     if (!targetRows.length) {
//       throw new Error("USER_NOT_FOUND");
//     }

//     // Require an existing connection in either direction.
//     const connectionRows = await tx`
//       SELECT 1
//       FROM player_connections
//       WHERE (
//         user_id = ${requesterId}
//         AND connected_user_id = ${targetId}
//       )
//       OR (
//         user_id = ${targetId}
//         AND connected_user_id = ${requesterId}
//       )
//       LIMIT 1
//     `;

//     if (!connectionRows.length) {
//       throw new Error("USERS_NOT_CONNECTED");
//     }

//     // Check whether the member is already in the group.
//     const existingRows = await tx`
//       SELECT 1
//       FROM group_members
//       WHERE group_id = ${groupId}
//         AND user_id = ${targetId}
//       LIMIT 1
//     `;

//     if (!existingRows.length) {
//       const countRows = await tx`
//         SELECT COUNT(DISTINCT user_id)::int AS member_count
//         FROM group_members
//         WHERE group_id = ${groupId}
//       `;

//       const currentCount = countRows[0]?.member_count ?? 0;
//       const maxMembers = Number(group.max_members);

//       if (Number.isFinite(maxMembers) && currentCount >= maxMembers) {
//         throw new Error("GROUP_FULL");
//       }

//       await tx`
//         INSERT INTO group_members (group_id, user_id)
//         VALUES (${groupId}, ${targetId})
//         ON CONFLICT DO NOTHING
//       `;
//     }

//     // Keep the group's chat membership in sync.
//     const conversationRows = await tx`
//       SELECT id
//       FROM conversations
//       WHERE group_id = ${groupId}
//       LIMIT 1
//     `;

//     if (conversationRows.length) {
//       await tx`
//         INSERT INTO conversation_participants (conversation_id, user_id)
//         VALUES (${conversationRows[0].id}, ${targetId})
//         ON CONFLICT DO NOTHING
//       `;
//     }

//     // Return the real count, not a guessed currentCount + 1.
//     const finalCountRows = await tx`
//       SELECT COUNT(DISTINCT user_id)::int AS member_count
//       FROM group_members
//       WHERE group_id = ${groupId}
//     `;

//     return {
//       groupId,
//       memberId: targetId,
//       memberCount: finalCountRows[0]?.member_count ?? 0,
//     };
//   });
// };

import { sql } from "../config/db.js";
import { createGroupConversation } from "./chat.service.js";

const DEFAULT_AVATAR_COLOR = "#6366f1";

const resolveSportId = async (sportName) => {
  if (!sportName) return null;

  const rows = await sql`
    SELECT id
    FROM sports
    WHERE name = ${sportName}
    LIMIT 1
  `;

  return rows[0]?.id ?? null;
};

/**
 * True if userA and userB have a Discover connection (either ordering).
 */
export const areConnected = async (userA, userB) => {
  const rows = await sql`
    SELECT 1
    FROM player_connections
    WHERE (
      user1_id = ${userA}::uuid
      AND user2_id = ${userB}::uuid
    )
    OR (
      user1_id = ${userB}::uuid
      AND user2_id = ${userA}::uuid
    )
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

  const countRows = await sql`
    SELECT COUNT(DISTINCT user_id)::int AS member_count
    FROM group_members
    WHERE group_id = ${group.id}::uuid
  `;

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    sportName: sportName || null,
    memberCount: countRows[0]?.member_count ?? 0,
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
        SELECT COUNT(DISTINCT gm2.user_id)::int
        FROM group_members gm2
        WHERE gm2.group_id = g.id
      ) AS member_count,
      conv.id AS conversation_id,
      conv.avatar_color,
      'squad' AS source
    FROM groups g
    JOIN group_members gm
      ON gm.group_id = g.id
     AND gm.user_id = ${userId}::uuid
    LEFT JOIN sports s
      ON s.id = g.sport_id
    LEFT JOIN LATERAL (
      SELECT id, avatar_color
      FROM conversations
      WHERE group_id = g.id
      ORDER BY created_at ASC
      LIMIT 1
    ) conv ON true
    WHERE g.merged_into_group_id IS NULL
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
          SELECT COUNT(DISTINCT cp.user_id)::int
          FROM conversation_participants cp
          WHERE cp.conversation_id = c.id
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
    // Compatibility with older schemas that may not have created_by.
  }

  const squadIds = new Set(squadRows.map((r) => String(r.id)));

  const allRows = [
    ...squadRows,
    ...chatGroupRows.filter((r) => !squadIds.has(String(r.id))),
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
export const addMemberToGroup = async (groupId, requesterId, targetId) => {
  if (String(requesterId) === String(targetId)) {
    throw new Error("CANNOT_ADD_SELF");
  }

  return await sql.begin(async (tx) => {
    // Lock the group row to serialize concurrent additions.
    const groupRows = await tx`
      SELECT id, name, max_members
      FROM groups
      WHERE id = ${groupId}::uuid
        AND merged_into_group_id IS NULL
      FOR UPDATE
    `;

    if (!groupRows.length) {
      throw new Error("GROUP_NOT_FOUND");
    }

    const group = groupRows[0];

    const requesterRows = await tx`
      SELECT 1
      FROM group_members
      WHERE group_id = ${groupId}::uuid
        AND user_id = ${requesterId}::uuid
      LIMIT 1
    `;

    if (!requesterRows.length) {
      throw new Error("NOT_GROUP_MEMBER");
    }

    const targetRows = await tx`
      SELECT id
      FROM users
      WHERE id = ${targetId}::uuid
      LIMIT 1
    `;

    if (!targetRows.length) {
      throw new Error("USER_NOT_FOUND");
    }

    // Use the same connection schema as areConnected().
    const connectionRows = await tx`
      SELECT 1
      FROM player_connections
      WHERE (
        user1_id = ${requesterId}::uuid
        AND user2_id = ${targetId}::uuid
      )
      OR (
        user1_id = ${targetId}::uuid
        AND user2_id = ${requesterId}::uuid
      )
      LIMIT 1
    `;

    if (!connectionRows.length) {
      throw new Error("NOT_CONNECTED");
    }

    const existingRows = await tx`
      SELECT 1
      FROM group_members
      WHERE group_id = ${groupId}::uuid
        AND user_id = ${targetId}::uuid
      LIMIT 1
    `;

    if (!existingRows.length) {
      const countRows = await tx`
        SELECT COUNT(DISTINCT user_id)::int AS member_count
        FROM group_members
        WHERE group_id = ${groupId}::uuid
      `;

      const currentCount = Number(countRows[0]?.member_count ?? 0);
      const maxMembers = Number(group.max_members);

      if (
        group.max_members != null &&
        Number.isFinite(maxMembers) &&
        currentCount >= maxMembers
      ) {
        throw new Error("GROUP_FULL");
      }

      await tx`
        INSERT INTO group_members (group_id, user_id, role)
        VALUES (${groupId}::uuid, ${targetId}::uuid, 'member')
        ON CONFLICT DO NOTHING
      `;
    }

    // Keep linked group chat membership in sync.
    const conversationRows = await tx`
      SELECT id
      FROM conversations
      WHERE group_id = ${groupId}::uuid
      ORDER BY created_at ASC
      LIMIT 1
    `;

    if (conversationRows.length) {
      await tx`
        INSERT INTO conversation_participants (conversation_id, user_id)
        VALUES (
          ${conversationRows[0].id}::uuid,
          ${targetId}::uuid
        )
        ON CONFLICT DO NOTHING
      `;
    }

    // Always return the database's actual count.
    const finalCountRows = await tx`
      SELECT COUNT(DISTINCT user_id)::int AS member_count
      FROM group_members
      WHERE group_id = ${groupId}::uuid
    `;

    return {
      added: existingRows.length === 0,
      alreadyMember: existingRows.length > 0,
      group: {
        id: group.id,
        name: group.name,
        memberCount: Number(finalCountRows[0]?.member_count ?? 0),
        conversationId: conversationRows[0]?.id ?? null,
      },
    };
  });
};
