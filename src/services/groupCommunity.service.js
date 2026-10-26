import { sql } from "../config/db.js";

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
    SELECT id, name, sport_id
    FROM groups
    WHERE id IN (${sourceGroupId}::uuid, ${targetGroupId}::uuid)
  `;
  if (groups.length !== 2) throw new Error("GROUP_NOT_FOUND");

  const source = groups.find((group) => group.id === sourceGroupId);
  const target = groups.find((group) => group.id === targetGroupId);
  if (!source || !target) throw new Error("GROUP_NOT_FOUND");
  if (source.sport_id && target.sport_id && source.sport_id !== target.sport_id) {
    throw new Error("SPORT_MISMATCH");
  }

  try {
    const rows = await sql`
      INSERT INTO group_merge_requests
        (source_group_id, target_group_id, proposed_by, source_approved_by, message)
      VALUES (
        ${sourceGroupId}::uuid,
        ${targetGroupId}::uuid,
        ${userId}::uuid,
        ${userId}::uuid,
        ${message ? String(message).trim().slice(0, 500) : null}
      )
      RETURNING id, source_group_id, target_group_id, status, message, created_at, updated_at
    `;
    return rows[0];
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
      r.status,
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

  const requests = await sql`
    SELECT id, source_group_id, target_group_id, status
    FROM group_merge_requests
    WHERE id = ${requestId}::uuid
    LIMIT 1
  `;
  if (!requests.length) throw new Error("REQUEST_NOT_FOUND");
  const request = requests[0];

  if (request.status !== "pending") throw new Error("REQUEST_NOT_PENDING");

  if (action === "cancel") {
    if (!(await groupAdmin(request.source_group_id, userId))) {
      throw new Error("SOURCE_ADMIN_REQUIRED");
    }
    const rows = await sql`
      UPDATE group_merge_requests
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = ${requestId}::uuid AND status = 'pending'
      RETURNING id, status, updated_at
    `;
    if (!rows.length) throw new Error("REQUEST_NOT_PENDING");
    return rows[0];
  }

  if (!(await groupAdmin(request.target_group_id, userId))) {
    throw new Error("TARGET_ADMIN_REQUIRED");
  }

  const status = action === "approve" ? "approved" : "declined";
  const rows = await sql`
    UPDATE group_merge_requests
    SET status = ${status},
        target_approved_by = ${action === "approve" ? userId : null}::uuid,
        target_decided_at = NOW(),
        updated_at = NOW()
    WHERE id = ${requestId}::uuid AND status = 'pending'
    RETURNING id, status, target_approved_by, target_decided_at, updated_at
  `;
  if (!rows.length) throw new Error("REQUEST_NOT_PENDING");
  return rows[0];
};
