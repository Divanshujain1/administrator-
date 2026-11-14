import { describe, expect, it } from "vitest";
import { resolveNotificationHref, safeNotificationHref } from "./notificationRoutes";

const matchId = "0c72f0a4-a6e4-4d2f-92d8-5e3e752ce031";

describe("notification destinations", () => {
  it("sends merge request notifications to the groups page", () => {
    const deepLink = `/communities?mergeRequestId=07fd3330-59e3-43e1-a0bc-ed4771c87bfa`;
    expect(resolveNotificationHref({ type: "merge_request", deep_link: deepLink })).toBe("/groups");
    for (const type of ["group_merge_request", "GROUP_MERGE_REQUEST", "groupMergeRequest", "Merge Request"]) {
      expect(resolveNotificationHref({ type, deepLink })).toBe("/groups");
    }
    expect(resolveNotificationHref({ type: "unknown", deepLink })).toBe("/groups");
    expect(resolveNotificationHref({ type: "group_merge_request_accepted", deepLink })).toBe("/groups");
    expect(resolveNotificationHref({ type: "group_merge_request_rejected", deepLink })).toBe("/groups");
  });
  it("uses match details for join requests and reminders", () => {
    expect(resolveNotificationHref({ type: "match_join_request", data: { matchId } })).toBe(`/play/${matchId}`);
    expect(resolveNotificationHref({ type: "match_reminder_2h", referenceId: matchId, referenceType: "match" })).toBe(`/play/${matchId}`);
  });
  it("keeps play call and group notifications on their existing pages", () => {
    expect(resolveNotificationHref({ type: "play_call" })).toBe("/play-calls");
    expect(resolveNotificationHref({ type: "group_invitation", referenceId: matchId, referenceType: "group" })).toBe(`/groups/${matchId}`);
  });
  it("rejects external, malformed, and protocol-relative links", () => {
    expect(safeNotificationHref("https://example.com")).toBe("/notifications");
    expect(safeNotificationHref("//example.com")).toBe("/notifications");
    expect(safeNotificationHref("javascript:alert(1)")).toBe("/notifications");
  });
  it("preserves a valid relative destination and falls back when missing", () => {
    expect(safeNotificationHref("/events/123")).toBe("/events/123");
    expect(resolveNotificationHref({ type: "unknown", deepLink: null })).toBe("");
  });
});
