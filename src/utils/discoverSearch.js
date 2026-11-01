export const normalizeDiscoverSearchQuery = (value) => {
  if (typeof value !== "string") {
    return { query: null, error: "Search query must be text" };
  }
  const query = value.trim().replace(/\s+/gu, " ");
  if ([...query].some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  })) {
    return { query: null, error: "Search query contains invalid characters" };
  }
  if (query.length < 2) {
    return { query: null, error: "Search query must contain at least 2 characters" };
  }
  if (query.length > 60) {
    return { query: null, error: "Search query cannot exceed 60 characters" };
  }
  return { query, error: null };
};

export const escapeDiscoverSearchPattern = (value) =>
  String(value).replace(/[\\%_]/gu, "\\$&");
