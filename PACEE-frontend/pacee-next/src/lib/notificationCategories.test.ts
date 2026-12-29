import { describe, expect, it } from "vitest";
import {
  filterNotificationItems,
  mergeNotificationCategories,
  normalizeNotificationCategory,
  notificationCategoryLabel,
} from "./notificationCategories";

const activeCategories = ["match", "messages", "payment", "reminder", "safety", "merge", "group", "social"] as const;
const notifications = activeCategories.flatMap((category) => [
  { id: `${category}-read`, category, isRead: true },
  { id: `${category}-unread`, category: category.toUpperCase(), isRead: false },
]);

describe("notification category filters", () => {
  it.each(activeCategories)("filters only %s notifications", (category) => {
    const matches = filterNotificationItems(notifications, category, "all");
    expect(matches).toHaveLength(2);
    expect(matches.every((item) => normalizeNotificationCategory(item.category) === category)).toBe(true);
  });

  it("keeps All categories as the unfiltered default", () => {
    expect(filterNotificationItems(notifications, "", "all")).toEqual(notifications);
  });

  it("combines category and unread filters, and All categories restores the unread set", () => {
    expect(filterNotificationItems(notifications, "MATCH", "unread").map((item) => item.id)).toEqual(["match-unread"]);
    expect(filterNotificationItems(notifications, "", "unread")).toHaveLength(activeCategories.length);
  });

  it("keeps category and unread filtering consistent across loaded pages", () => {
    const firstPage = notifications.slice(0, 4);
    const laterPage = notifications.slice(4);
    const loadedPages = [...firstPage, ...laterPage];
    expect(filterNotificationItems(loadedPages, "social", "unread").map((item) => item.id)).toEqual(["social-unread"]);
  });

  it("deduplicates case and whitespace variants while accumulating later pages", () => {
    const firstPage = mergeNotificationCategories(["MATCH", "match ", "group"]);
    const allPages = mergeNotificationCategories(firstPage, [" Match", "GROUP", "social"]);
    expect(allPages).toEqual(["group", "match", "social"]);
  });

  it("formats labels from actual category keys", () => {
    expect(notificationCategoryLabel(" GROUP ")).toBe("Group");
    expect(notificationCategoryLabel("SOCIAL")).toBe("Social");
  });

  it("does not surface empty or non-string category values", () => {
    expect(mergeNotificationCategories(["", "  ", null, undefined])).toEqual([]);
  });

  it("does not surface categories the notification registry does not support", () => {
    expect(mergeNotificationCategories(["event", "venue", "messages"])).toEqual(["messages"]);
  });
});
