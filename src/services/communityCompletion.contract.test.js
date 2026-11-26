import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFrontendSource } from "./frontendSource.test-helper.js";

const serviceSource = readFileSync(new URL("./groupCommunity.service.js", import.meta.url), "utf8");
const sessionSource = readFileSync(new URL("./groupSessions.service.js", import.meta.url), "utf8");
const groupsSource = readFileSync(new URL("./groups.service.js", import.meta.url), "utf8");
const groupDetailsSource = readFileSync(new URL("./groupDetails.service.js", import.meta.url), "utf8");
const controllerSource = readFileSync(new URL("../controllers/groupCommunity.controller.js", import.meta.url), "utf8");
const groupsControllerSource = readFileSync(new URL("../controllers/groups.controller.js", import.meta.url), "utf8");
const uiSource = readFrontendSource("src/app/communities/CommunityGroupsUI.tsx");

test("merger expiry uses the approved 60-minute limit for proposals and decisions", () => {
  assert.match(serviceSource, /const GROUP_MERGE_TTL_MINUTES = 60/);
  assert.equal((serviceSource.match(/created_at <= NOW\(\) - \(\$\{GROUP_MERGE_TTL_MINUTES\} \* INTERVAL '1 minute'\)/g) || []).length, 4);
  assert.match(serviceSource, /if \(result\.is_expired\) throw new Error\("REQUEST_EXPIRED"\)/);
});

test("approved mergers notify transferred source members after the membership transfer", () => {
  assert.match(serviceSource, /ARRAY_AGG\(sm\.user_id\)/);
  assert.match(controllerSource, /approved \? request\.transferred_user_ids : \[\]/);
  assert.match(controllerSource, /Source-group memberships and chat participation moved/);
  if (uiSource) assert.match(uiSource, /Merger completed\. Source-group memberships and chat participation have moved/);
});

test("session listing returns a complete active and historical schedule inventory", () => {
  const scheduleQuery = sessionSource.match(/const scheduleRows = await sql`([\s\S]*?)`;/)?.[1];
  assert.ok(scheduleQuery, "schedule inventory query should be present");
  assert.match(scheduleQuery, /FROM group_recurring_sessions/);
  assert.match(scheduleQuery, /WHERE group_id = \$\{groupId\}::uuid/);
  assert.doesNotMatch(scheduleQuery, /WHERE[^`]*is_active\s*(?:=\s*TRUE)?\s*(?:AND|$)/i);
  assert.match(sessionSource, /schedules: scheduleRows\.map/);
});

test("merged groups cannot receive new members and membership errors map to forbidden", () => {
  assert.match(groupsSource, /WHERE id = \$\{groupId\}::uuid\s+AND merged_into_group_id IS NULL\s+FOR UPDATE/);
  assert.match(groupsControllerSource, /NOT_GROUP_MEMBER:\s*\{\s*status: 403/);
});

test("member details expose joined date without presenting stale trust counters", () => {
  assert.match(groupDetailsSource, /gm\.joined_at/);
  assert.match(groupDetailsSource, /joinedAt: member\.joined_at/);
  assert.match(groupDetailsSource, /respectScore: null/);
  assert.match(groupDetailsSource, /matchesPlayed: null/);
});
