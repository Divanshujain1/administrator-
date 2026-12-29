export const MATCH_SKILL_LEVELS = Object.freeze([
  "beginner",
  "intermediate",
  "advanced",
  "all_levels",
]);

export const isValidMatchSkillLevel = (value) =>
  typeof value === "string" && MATCH_SKILL_LEVELS.includes(value);
