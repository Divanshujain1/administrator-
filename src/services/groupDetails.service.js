
import { sql } from "../config/db.js";

export const getGroupDetails = async (groupId) => {
  const groupRows = await sql`
    SELECT
      g.id,
      g.name,
      g.description,
      g.max_members,
      g.created_at,
      s.name AS sport_name,
      COUNT(gm.user_id)::int AS member_count
    FROM groups g
    LEFT JOIN sports s ON s.id = g.sport_id
    LEFT JOIN group_members gm ON gm.group_id = g.id
    WHERE g.id = ${groupId}::uuid
    GROUP BY g.id, s.name
    LIMIT 1
  `;

  if (!groupRows.length) {
    throw new Error("GROUP_NOT_FOUND");
  }

  const group = groupRows[0];

  const memberRows = await sql`
    SELECT
      u.id AS user_id,
      COALESCE(
        NULLIF(TRIM(CONCAT_WS(' ', p.first_name, p.last_name)), ''),
        NULLIF(TRIM(u.display_name), ''),
        'Player'
      ) AS display_name,
      COALESCE(p.photo_url, u.photo_url) AS photo_url,
      p.city,
      p.bio,
      COALESCE(p.reliability_score, 0) AS reliability_score,
      COALESCE(p.respect_score, 0) AS respect_score,
      COALESCE(p.matches_played, 0) AS matches_played,
      gm.role AS group_role,
      COALESCE(
        ARRAY_AGG(DISTINCT sp.name)
          FILTER (WHERE sp.name IS NOT NULL),
        ARRAY[]::text[]
      ) AS sports
    FROM group_members gm
    JOIN users u ON u.id = gm.user_id
    LEFT JOIN profiles p ON p.user_id = u.id
    LEFT JOIN user_sports us ON us.user_id = u.id
    LEFT JOIN sports sp ON sp.id = us.sport_id
    WHERE gm.group_id = ${groupId}::uuid
    GROUP BY
      u.id,
      u.display_name,
      u.photo_url,
      p.first_name,
      p.last_name,
      p.photo_url,
      p.city,
      p.bio,
      p.reliability_score,
      p.respect_score,
      p.matches_played,
      gm.role
    ORDER BY
      CASE WHEN gm.role = 'admin' THEN 0 ELSE 1 END,
      display_name ASC
  `;

  return {
    id: group.id,
    name: group.name,
    description: group.description,
    sportName: group.sport_name,
    memberCount: Number(group.member_count ?? 0),
    maxMembers:
      group.max_members == null ? null : Number(group.max_members),
    createdAt: group.created_at,
    members: memberRows.map((member) => ({
      id: member.user_id,
      displayName: member.display_name,
      photoURL: member.photo_url,
      city: member.city,
      bio: member.bio,
      sports: member.sports ?? [],
      role: member.group_role,
      reliabilityScore: Number(member.reliability_score ?? 0),
      respectScore: Number(member.respect_score ?? 0),
      matchesPlayed: Number(member.matches_played ?? 0),
    })),
  };
};
