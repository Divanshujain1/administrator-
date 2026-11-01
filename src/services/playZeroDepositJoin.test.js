import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const matchesService = readFileSync(new URL("./matches.service.js", import.meta.url), "utf8");
const joinCoordinator = readFileSync(
  new URL("../../../PACEE-frontend/pacee-next/src/lib/playJoinWithPayments.ts", import.meta.url),
  "utf8",
);
const matchDetail = readFileSync(
  new URL("../../../PACEE-frontend/pacee-next/src/app/play/[matchId]/MatchDetailClient.tsx", import.meta.url),
  "utf8",
);
const chatService = readFileSync(new URL("./chat.service.js", import.meta.url), "utf8");

test("zero organizer deposit bypasses the weekly commitment gate on the backend", () => {
  const joinFlow = matchesService.slice(
    matchesService.indexOf("export const createJoinRequest"),
    matchesService.indexOf("export const respondToJoinRequest"),
  );
  assert.match(joinFlow, /organizerDepositPaise\s*=\s*depositRupeesToPaise\(match\.deposit_amount\)/);
  assert.match(joinFlow, /\$\{organizerDepositPaise\}\s*=\s*0\s+OR\s+usage\.used\s*<\s*2\s+OR\s+EXISTS\s*\(SELECT 1 FROM eligible_payment\)/);
  assert.match(joinFlow, /FROM match_commitment_payments[\s\S]*?AND \$\{organizerDepositPaise\} > 0/);
  assert.match(joinFlow, /\$\{organizerDepositPaise\}\s*=\s*0\s+OR EXISTS \(SELECT 1 FROM eligible_organizer_deposit\)/);
});

test("frontend submits the join request before invoking either payment flow", () => {
  const joinIndex = joinCoordinator.indexOf("await join();");
  const organizerPaymentIndex = joinCoordinator.indexOf("payMatchOrganizerDeposit({");
  const commitmentPaymentIndex = joinCoordinator.indexOf("payMatchCommitmentDeposit({");
  assert.ok(joinIndex >= 0);
  assert.ok(organizerPaymentIndex > joinIndex);
  assert.ok(commitmentPaymentIndex > joinIndex);
  assert.match(joinCoordinator, /apiError\.status !== 402/);
});

test("cancelled matches remain visible in detail and cannot be joined", () => {
  assert.match(matchesService, /export const getMatchById[\s\S]*?WHERE m\.id = \$\{matchId\}/);
  assert.match(matchDetail, /This match was cancelled by the organizer/);
  assert.match(matchDetail, /match\.status\.toLowerCase\(\) !== "open"/);
});

test("match chat membership changes stay routed through Play roster authorization", () => {
  assert.match(chatService, /if \(convRows\[0\]\.match_id\) throw new Error\("MATCH_PARTICIPANTS_MANAGED_BY_PLAY"\)/);
});

test("cancelled matches cannot receive attendance penalties", () => {
  const attendanceFlow = matchesService.slice(
    matchesService.indexOf("export const recordMatchAttendance"),
    matchesService.indexOf("// ─── Match MVP"),
  );
  assert.match(attendanceFlow, /status === "cancelled"\) throw new Error\("MATCH_CANCELLED"\)/);
});

test("approval and rejection serialize through the match row and update only pending requests", () => {
  const responseFlow = matchesService.slice(
    matchesService.indexOf("export const respondToJoinRequest"),
    matchesService.indexOf("export const moveMatchPlayerToBench"),
  );
  assert.match(responseFlow, /SELECT id FROM matches WHERE id = \$\{req\.match_id\} AND creator_id = \$\{creatorId\} FOR UPDATE/);
  assert.match(responseFlow, /status = 'pending' AND EXISTS \(SELECT 1 FROM guarded_match\)/);
  assert.match(responseFlow, /WHERE id = \$\{requestId\} AND match_id = \$\{req\.match_id\} AND status = 'pending'/);
});
