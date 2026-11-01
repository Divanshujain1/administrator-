import { sql } from "../config/db.js";

const GROUP_MERGE_TTL_MINUTES = 60;

const groupAdmin = async (groupId, userId) => {
  const rows = await sql`
    SELECT 1
    FROM group_members
    WHERE group_id = ${groupId}::uuid
      AND user_id = ${userId}::uuid
      AND role = 'admin'
    LIMIT 1
  `;
  return rows.length > 0;
};


export const listDiscoverableGroups = async ({ search = "", sport = "" } = {}) => {
  const safeSearch = String(search).trim().slice(0, 100);
  const safeSport = String(sport).trim().slice(0, 80);

  const rows = await sql`
    SELECT
      g.id,
      g.name,
      g.description,
      g.max_members,
      s.name AS sport_name,
      g.created_at,
      COUNT(gm.user_id)::int AS member_count,
      EXISTS (
        SELECT 1 FROM group_members mine
        WHERE mine.group_id = g.id AND mine.role = 'admin'
      ) AS has_admin
    FROM groups g
    LEFT JOIN sports s ON s.id = g.sport_id
    LEFT JOIN group_members gm ON gm.group_id = g.id
    WHERE (${safeSearch} = '' OR g.name ILIKE '%' || ${safeSearch} || '%'
      OR COALESCE(g.description, '') ILIKE '%' || ${safeSearch} || '%')
      AND (${safeSport} = '' OR LOWER(COALESCE(s.name, '')) = LOWER(${safeSport}))
      AND g.merged_into_group_id IS NULL
    GROUP BY g.id, s.name
    ORDER BY g.created_at DESC
    LIMIT 100
  `;

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    sportName: row.sport_name,
    memberCount: Number(row.member_count ?? 0),
    maxMembers:
      row.max_members == null ? null : Number(row.max_members),
    createdAt: row.created_at,
  }));
};


export const createGroupMergeProposal = async ({
  sourceGroupId,
  targetGroupId,
  userId,
  message = null,
}) => {
  if (sourceGroupId === targetGroupId) throw new Error("SAME_GROUP");
  if (!(await groupAdmin(sourceGroupId, userId))) throw new Error("SOURCE_ADMIN_REQUIRED");

  const groups = await sql`
    SELECT id, name, sport_id, merged_into_group_id
    FROM groups
    WHERE id IN (${sourceGroupId}::uuid, ${targetGroupId}::uuid)
  `;
  if (groups.length !== 2) throw new Error("GROUP_NOT_FOUND");

  const source = groups.find((group) => group.id === sourceGroupId);
  const target = groups.find((group) => group.id === targetGroupId);
  if (!source || !target) throw new Error("GROUP_NOT_FOUND");
  if (source.merged_into_group_id || target.merged_into_group_id) {
    throw new Error("GROUP_ALREADY_MERGED");
  }
  if (source.sport_id && target.sport_id && source.sport_id !== target.sport_id) {
    throw new Error("SPORT_MISMATCH");
  }
  const targetAdminRows = await sql`
    SELECT user_id FROM group_members WHERE group_id = ${targetGroupId}::uuid AND role = 'admin'
  `;

  try {
    const rows = await sql`
      WITH expired_pending AS (
        UPDATE group_merge_requests
        SET status = 'cancelled', target_decided_at = NOW(), updated_at = NOW()
        WHERE source_group_id = ${sourceGroupId}::uuid
          AND target_group_id = ${targetGroupId}::uuid
          AND status = 'pending'
          AND created_at <= NOW() - (${GROUP_MERGE_TTL_MINUTES} * INTERVAL '1 minute')
        RETURNING id
      )
      INSERT INTO group_merge_requests
        (source_group_id, target_group_id, proposed_by, source_approved_by, message)
      SELECT
        ${sourceGroupId}::uuid,
        ${targetGroupId}::uuid,
        ${userId}::uuid,
        ${userId}::uuid,
        ${message ? String(message).trim().slice(0, 500) : null}
      WHERE (SELECT COUNT(*) FROM expired_pending) >= 0
      RETURNING id, source_group_id, target_group_id, status, message, created_at, updated_at
    `;
    return { ...rows[0], target_admin_ids: targetAdminRows.map((row) => row.user_id) };
  } catch (error) {
    if (error?.code === "23505") {
      throw new Error("DUPLICATE_PROPOSAL", { cause: error });
    }
    throw error;
  }
};

export const listGroupMergeProposals = async (userId) => {
  return sql`
    SELECT
      r.id,
      r.source_group_id,
      r.target_group_id,
      source.name AS source_group_name,
      target.name AS target_group_name,
      r.proposed_by,
      r.source_approved_by,
      r.target_approved_by,
      CASE WHEN r.status = 'pending'
        AND r.created_at <= NOW() - (${GROUP_MERGE_TTL_MINUTES} * INTERVAL '1 minute')
        THEN 'expired' ELSE r.status END AS status,
      (r.status = 'pending'
        AND r.created_at <= NOW() - (${GROUP_MERGE_TTL_MINUTES} * INTERVAL '1 minute')) AS expired,
      r.message,
      r.created_at,
      r.updated_at,
      r.target_decided_at,
      EXISTS (
        SELECT 1 FROM group_members gm
        WHERE gm.group_id = r.target_group_id
          AND gm.user_id = ${userId}::uuid
          AND gm.role = 'admin'
      ) AS can_respond,
      EXISTS (
        SELECT 1 FROM group_members gm
        WHERE gm.group_id = r.source_group_id
          AND gm.user_id = ${userId}::uuid
          AND gm.role = 'admin'
      ) AS can_cancel
    FROM group_merge_requests r
    JOIN groups source ON source.id = r.source_group_id
    JOIN groups target ON target.id = r.target_group_id
    WHERE EXISTS (
      SELECT 1 FROM group_members gm
      WHERE gm.user_id = ${userId}::uuid
        AND gm.role = 'admin'
        AND gm.group_id IN (r.source_group_id, r.target_group_id)
    )
    ORDER BY r.created_at DESC
    LIMIT 100
  `;
};

export const decideGroupMergeProposal = async ({ requestId, userId, action }) => {
  if (!["approve", "decline", "cancel"].includes(action)) {
    throw new Error("INVALID_ACTION");
  }

  const rows = await sql`
    WITH request AS MATERIALIZED (
      SELECT id, source_group_id, target_group_id, source_approved_by, status, created_at
      FROM group_merge_requests
      WHERE id = ${requestId}::uuid
      FOR UPDATE
    ),
    locked_groups AS MATERIALIZED (
      SELECT g.id, g.merged_into_group_id
      FROM groups g
      JOIN request r ON g.id IN (r.source_group_id, r.target_group_id)
      ORDER BY g.id
      FOR UPDATE OF g
    ),
    locked_admins AS MATERIALIZED (
      SELECT gm.group_id, gm.user_id, gm.role
      FROM group_members gm
      JOIN request r ON gm.group_id IN (r.source_group_id, r.target_group_id)
      WHERE gm.user_id IN (${userId}::uuid, (SELECT source_approved_by FROM request))
      FOR UPDATE OF gm
    ),
    authorization AS MATERIALIZED (
      SELECT r.*,
        (SELECT COUNT(*) = 2 FROM locked_groups) AS groups_present,
        (SELECT COUNT(*) = 2 AND COUNT(*) FILTER (WHERE merged_into_group_id IS NULL) = 2
         FROM locked_groups) AS groups_active,
        (r.status = 'pending'
          AND r.created_at <= NOW() - (${GROUP_MERGE_TTL_MINUTES} * INTERVAL '1 minute')) AS is_expired,
        EXISTS (
          SELECT 1 FROM locked_admins
          WHERE group_id = r.source_group_id AND user_id = ${userId}::uuid AND role = 'admin'
        ) AS source_admin,
        EXISTS (
          SELECT 1 FROM locked_admins
          WHERE group_id = r.target_group_id AND user_id = ${userId}::uuid AND role = 'admin'
        ) AS target_admin,
        EXISTS (
          SELECT 1 FROM locked_admins
          WHERE group_id = r.source_group_id AND user_id = r.source_approved_by AND role = 'admin'
        ) AS source_approver_is_admin
      FROM request r
    ),
    eligible AS MATERIALIZED (
      SELECT * FROM authorization
      WHERE status = 'pending'
        AND NOT is_expired
        AND groups_active
        AND (
          (${action} IN ('approve', 'decline') AND target_admin
            AND (${action} <> 'approve' OR source_approver_is_admin))
          OR (${action} = 'cancel' AND source_admin)
        )
    ),
    source_members AS MATERIALIZED (
      SELECT gm.group_id, gm.user_id, gm.role, gm.joined_at
      FROM group_members gm
      JOIN eligible e ON e.source_group_id = gm.group_id
      WHERE ${action} = 'approve'
    ),
    target_conversation AS MATERIALIZED (
      SELECT c.id
      FROM conversations c
      JOIN eligible e ON c.group_id = e.target_group_id
      WHERE ${action} = 'approve'
      ORDER BY c.created_at ASC
      LIMIT 1
    ),
    target_members AS (
      INSERT INTO group_members (group_id, user_id, role, joined_at)
      SELECT e.target_group_id, sm.user_id, sm.role, sm.joined_at
      FROM source_members sm
      CROSS JOIN eligible e
      WHERE ${action} = 'approve'
      ON CONFLICT (group_id, user_id) DO UPDATE
      SET role = CASE
            WHEN group_members.role = 'admin' OR EXCLUDED.role = 'admin' THEN 'admin'
            ELSE 'member'
          END,
          joined_at = LEAST(group_members.joined_at, EXCLUDED.joined_at)
      RETURNING user_id
    ),
    target_chat_members AS (
      INSERT INTO conversation_participants (conversation_id, user_id)
      SELECT tc.id, sm.user_id
      FROM target_conversation tc
      CROSS JOIN source_members sm
      ON CONFLICT (conversation_id, user_id) DO NOTHING
      RETURNING user_id
    ),
    source_chat_members_removed AS (
      DELETE FROM conversation_participants cp
      USING eligible e, source_members sm
      WHERE ${action} = 'approve'
        AND cp.user_id = sm.user_id
        AND cp.conversation_id IN (
          SELECT c.id FROM conversations c WHERE c.group_id = e.source_group_id
        )
      RETURNING cp.user_id
    ),
    source_members_removed AS (
      DELETE FROM group_members gm
      USING eligible e
      WHERE ${action} = 'approve'
        AND gm.group_id = e.source_group_id
        AND (SELECT COUNT(*) FROM target_members) >= 0
        AND (SELECT COUNT(*) FROM target_chat_members) >= 0
        AND (SELECT COUNT(*) FROM source_chat_members_removed) >= 0
      RETURNING gm.user_id
    ),
    source_group_marked AS (
      UPDATE groups g
      SET merged_into_group_id = e.target_group_id,
          updated_at = NOW()
      FROM eligible e
      WHERE ${action} = 'approve'
        AND g.id = e.source_group_id
        AND (SELECT COUNT(*) FROM source_members_removed) >= 0
      RETURNING g.id
    ),
    changed AS (
      UPDATE group_merge_requests r
      SET status = CASE ${action}
            WHEN 'approve' THEN 'approved'
            WHEN 'decline' THEN 'declined'
            ELSE 'cancelled'
          END,
          target_approved_by = CASE WHEN ${action} = 'approve' THEN ${userId}::uuid ELSE NULL END,
          target_decided_at = CASE WHEN ${action} = 'cancel' THEN r.target_decided_at ELSE NOW() END,
          updated_at = NOW()
      FROM eligible e
      WHERE r.id = e.id
        AND (${action} <> 'approve' OR EXISTS (SELECT 1 FROM source_group_marked))
      RETURNING r.id, r.status, r.target_approved_by, r.target_decided_at, r.updated_at
    )
    SELECT a.status AS previous_status,
           a.groups_present,
           a.groups_active,
           a.is_expired,
           a.source_admin,
           a.target_admin,
           a.source_approver_is_admin,
           a.source_approved_by,
           changed.id,
           changed.status,
           changed.target_approved_by,
           changed.target_decided_at,
           changed.updated_at,
           (SELECT COALESCE(ARRAY_AGG(sm.user_id), ARRAY[]::uuid[]) FROM source_members sm) AS transferred_user_ids
    FROM authorization a
    LEFT JOIN changed ON TRUE
  `;

  const result = rows[0];
  if (!result) throw new Error("REQUEST_NOT_FOUND");
  if (result.previous_status !== "pending") throw new Error("REQUEST_NOT_PENDING");
  if (result.is_expired) throw new Error("REQUEST_EXPIRED");
  if (!result.groups_present || !result.groups_active) throw new Error("GROUP_ALREADY_MERGED");
  if (action === "cancel" && !result.source_admin) throw new Error("SOURCE_ADMIN_REQUIRED");
  if (action !== "cancel" && !result.target_admin) throw new Error("TARGET_ADMIN_REQUIRED");
  if (action === "approve" && !result.source_approver_is_admin) {
    throw new Error("SOURCE_ADMIN_REQUIRED");
  }
  if (!result.id) throw new Error("REQUEST_NOT_PENDING");

  return {
    id: result.id,
    status: result.status,
    target_approved_by: result.target_approved_by,
    source_approved_by: result.source_approved_by,
    transferred_user_ids: result.transferred_user_ids ?? [],
    target_decided_at: result.target_decided_at,
    updated_at: result.updated_at,
  };
};
