import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFrontendSource } from "./frontendSource.test-helper.js";
import { MATCH_SKILL_LEVELS, isValidMatchSkillLevel } from "../utils/matchSkillLevel.js";

const matchesSource = readFileSync(new URL("./matches.service.js", import.meta.url), "utf8");
const createControllerSource = readFileSync(new URL("../controllers/matches.controller.js", import.meta.url), "utf8");
const routesSource = readFileSync(new URL("../routes/matches.routes.js", import.meta.url), "utf8");
const createFormSource = readFrontendSource("src/app/play/PlayClient.tsx");

test("all levels is a supported match skill value from UI through validation", () => {
  assert.deepEqual(MATCH_SKILL_LEVELS, ["beginner", "intermediate", "advanced", "all_levels"]);
  for (const level of MATCH_SKILL_LEVELS) assert.equal(isValidMatchSkillLevel(level), true);
  assert.equal(isValidMatchSkillLevel("expert"), false);
  if (createFormSource) assert.match(createFormSource, /"all_levels"/);
  assert.match(createControllerSource, /const validSkillLevels = MATCH_SKILL_LEVELS/);
  assert.match(routesSource, /enum: \[beginner, intermediate, advanced, all_levels\]/);
  assert.match(matchesSource, /if \(!isValidMatchSkillLevel\(skillLevel\)\)[\s\S]*?INVALID_SKILL_LEVEL/);
  assert.match(matchesSource, /skillLevel !== undefined[\s\S]*?INVALID_SKILL_LEVEL/);
});

test("unexpected join errors always produce an HTTP response", () => {
  const joinController = createControllerSource.slice(
    createControllerSource.indexOf("export const requestToJoin"),
    createControllerSource.indexOf("export const respondToJoinRequest"),
  );
  assert.match(joinController, /return sendUnexpectedError\(res, "Request to join error"/);
  assert.match(joinController, /await notifyBestEffort\(result\.matchCreatorId/);
});

test("post-commit match notifications do not turn successful actions into failed responses", () => {
  assert.match(createControllerSource, /await notifyBestEffort\(result\.requesterId/);
  assert.match(createControllerSource, /await notifyBestEffort\(result\.creatorId/);
  assert.match(createControllerSource, /await notifyBestEffort\(playerId,[\s\S]*?Match cancellation/);
});

test("group-only matches require group membership or accepted participation", () => {
  const detailLookup = matchesSource.slice(matchesSource.indexOf("export const getMatchById"), matchesSource.indexOf("export const canAccessMatchRealtime"));
  const feedLookup = matchesSource.slice(matchesSource.indexOf("export const getMatchesFeed"), matchesSource.indexOf("export const getMyCreatedMatches"));
  for (const lookup of [detailLookup, feedLookup]) {
    assert.match(lookup, /m\.visibility = 'group_only'/);
    assert.match(lookup, /FROM group_members gm[\s\S]*?gm\.user_id = \$\{(?:requesterId|userId)\}::uuid/);
    assert.match(lookup, /FROM match_join_requests jr[\s\S]*?jr\.status = 'accepted'/);
  }
});
