export const profileContextKey = (userId, sportId) => `${userId}:${sportId}`;

export const buildPlayCallProfileRequests = (rows, viewerId) => {
  const contexts = new Map();
  for (const row of rows) {
    const userId = row.sender_id === viewerId ? row.recipient_id : row.sender_id;
    if (!userId || row.sport_id == null) continue;
    const key = profileContextKey(userId, row.sport_id);
    if (!contexts.has(key)) contexts.set(key, { userId, sportId: row.sport_id });
  }
  return [...contexts.values()];
};
