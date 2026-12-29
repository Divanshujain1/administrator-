export type NotificationCategoryFilter = "all" | "unread";
const supportedCategories = new Set(["match", "messages", "group", "merge", "payment", "safety", "reminder", "social"]);

export type CategorizedNotification = {
  category?: string | null;
  isRead: boolean;
};

export function normalizeNotificationCategory(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
}

export function notificationCategoryLabel(value: string): string {
  return normalizeNotificationCategory(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function mergeNotificationCategories(...sources: Array<readonly (string | null | undefined)[]>): string[] {
  return [...new Set(sources.flatMap((values) => values
    .map(normalizeNotificationCategory)
    .filter((value) => supportedCategories.has(value))))].sort((left, right) => left.localeCompare(right));
}

export function filterNotificationItems<T extends CategorizedNotification>(
  items: readonly T[],
  category: string,
  filter: NotificationCategoryFilter,
): T[] {
  const selectedCategory = normalizeNotificationCategory(category);
  return items.filter((item) =>
    (filter !== "unread" || !item.isRead) &&
    (!selectedCategory || normalizeNotificationCategory(item.category) === selectedCategory),
  );
}
