import { test, before, after } from "node:test";
import assert from "node:assert/strict";

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = TEST_DATABASE_URL;

let sql;
let decideGroupMergeProposal;
let dbReachable = true;

try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
  ({ decideGroupMergeProposal } = await import("./groupCommunity.service.js"));
} catch {
  dbReachable = false;
}

const sourceLeader = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const targetLeader = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const sourceMember = "11111111-1111-4111-8111-111111111111";
const sharedMember = "22222222-2222-4222-8222-222222222222";
const outsider = "33333333-3333-4333-8333-333333333333";
const sourceGroup = "44444444-4444-4444-8444-444444444444";
const targetGroup = "55555555-5555-4555-8555-555555555555";
const mergeRequest = "66666666-6666-4666-8666-666666666666";
let sourceConversation;
let targetConversation;

const cleanup = async () => {
  await sql`DELETE FROM group_merge_requests WHERE id = ${mergeRequest}::uuid`;
  await sql`DELETE FROM conversations WHERE group_id IN (${sourceGroup}::uuid, ${targetGroup}::uuid)`;
  await sql`DELETE FROM groups WHERE id IN (${sourceGroup}::uuid, ${targetGroup}::uuid)`;
  await sql`DELETE FROM users WHERE id = ANY(${[
    sourceLeader,
    targetLeader,
    sourceMember,
    sharedMember,
    outsider,
  ]}::uuid[])`;
};

before(async () => {
  if (!dbReachable) return;
  await cleanup();

  for (const [id, uid] of [
    [sourceLeader, "test-group-merge-source-leader"],
    [targetLeader, "test-group-merge-target-leader"],
    [sourceMember, "test-group-merge-source-member"],
    [sharedMember, "test-group-merge-shared-member"],
    [outsider, "test-group-merge-outsider"],
  ]) {
    await sql`INSERT INTO users (id, firebase_uid, display_name) VALUES (${id}::uuid, ${uid}, ${uid})`;
  }

  await sql`
    INSERT INTO groups (id, name, creator_id) VALUES
      (${sourceGroup}::uuid, 'Merge source test group', ${sourceLeader}::uuid),
      (${targetGroup}::uuid, 'Merge target test group', ${targetLeader}::uuid)
  `;
  await sql`
    INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES
      (${sourceGroup}::uuid, ${sourceLeader}::uuid, 'admin', '2025-01-01T00:00:00Z'),
      (${sourceGroup}::uuid, ${sourceMember}::uuid, 'member', '2025-01-02T00:00:00Z'),
      (${sourceGroup}::uuid, ${sharedMember}::uuid, 'admin', '2025-01-03T00:00:00Z'),
      (${targetGroup}::uuid, ${targetLeader}::uuid, 'admin', '2025-01-01T00:00:00Z'),
      (${targetGroup}::uuid, ${sharedMember}::uuid, 'member', '2025-02-01T00:00:00Z')
  `;

  const sourceConversations = await sql`
    INSERT INTO conversations (type, name, group_id, created_by)
    VALUES ('group', 'Merge source test chat', ${sourceGroup}::uuid, ${sourceLeader}::uuid)
    RETURNING id
  `;
  const targetConversations = await sql`
    INSERT INTO conversations (type, name, group_id, created_by)
    VALUES ('group', 'Merge target test chat', ${targetGroup}::uuid, ${targetLeader}::uuid)
    RETURNING id
  `;
  sourceConversation = sourceConversations[0].id;
  targetConversation = targetConversations[0].id;

  await sql`
    INSERT INTO conversation_participants (conversation_id, user_id) VALUES
      (${sourceConversation}::uuid, ${sourceLeader}::uuid),
      (${sourceConversation}::uuid, ${sourceMember}::uuid),
      (${sourceConversation}::uuid, ${sharedMember}::uuid),
      (${targetConversation}::uuid, ${targetLeader}::uuid),
      (${targetConversation}::uuid, ${sharedMember}::uuid)
  `;
  await sql`
    INSERT INTO group_merge_requests (
      id, source_group_id, target_group_id, proposed_by, source_approved_by
    ) VALUES (
      ${mergeRequest}::uuid,
      ${sourceGroup}::uuid,
      ${targetGroup}::uuid,
      ${sourceLeader}::uuid,
      ${sourceLeader}::uuid
    )
  `;
});

after(async () => {
  if (dbReachable) await cleanup();
});

test(
  "both group admins are required and approval transfers memberships and chat participants once",
  { skip: !dbReachable && "DB not reachable — run scripts/test-db-up.sh first" },
  async () => {
    await assert.rejects(
      () => decideGroupMergeProposal({ requestId: mergeRequest, userId: outsider, action: "approve" }),
      /TARGET_ADMIN_REQUIRED/,
    );

    const result = await decideGroupMergeProposal({
      requestId: mergeRequest,
      userId: targetLeader,
      action: "approve",
    });
    assert.equal(result.status, "approved");
    assert.equal(result.target_approved_by, targetLeader);

    const memberships = await sql`
      SELECT user_id, role, joined_at
      FROM group_members WHERE group_id = ${targetGroup}::uuid ORDER BY user_id
    `;
    const byUser = Object.fromEntries(memberships.map((row) => [row.user_id, row]));
    assert.equal(Object.keys(byUser).length, 4);
    assert.equal(byUser[sourceLeader].role, "admin");
    assert.equal(byUser[sourceMember].role, "member");
    assert.equal(byUser[sharedMember].role, "admin");
    assert.equal(new Date(byUser[sharedMember].joined_at).toISOString(), "2025-01-03T00:00:00.000Z");

    const sourceMemberships = await sql`
      SELECT user_id FROM group_members WHERE group_id = ${sourceGroup}::uuid
    `;
    assert.deepEqual(sourceMemberships, []);

    const targetChatMember = await sql`
      SELECT 1 FROM conversation_participants
      WHERE conversation_id = ${targetConversation}::uuid AND user_id = ${sourceMember}::uuid
    `;
    const sourceChatMember = await sql`
      SELECT 1 FROM conversation_participants
      WHERE conversation_id = ${sourceConversation}::uuid AND user_id = ${sourceMember}::uuid
    `;
    assert.equal(targetChatMember.length, 1);
    assert.equal(sourceChatMember.length, 0);

    await assert.rejects(
      () => decideGroupMergeProposal({ requestId: mergeRequest, userId: targetLeader, action: "approve" }),
      /REQUEST_NOT_PENDING/,
    );
  },
);
