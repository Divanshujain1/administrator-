import test, { before, after } from "node:test";
import assert from "node:assert/strict";

const testDatabaseUrl = process.env.TEST_DATABASE_URL || "postgres://postgres:postgres@localhost:5455/pacee_test";
process.env.DATABASE_URL = testDatabaseUrl;
let sql;
let listMyBlocks;
let removeBlock;
let dbReachable = true;
try {
  ({ sql } = await import("../config/db.js"));
  await sql`SELECT 1`;
  ({ listMyBlocks, removeBlock } = await import("./blocks.service.js"));
} catch {
  dbReachable = false;
}

const blocker = "b1000000-0000-4000-8000-000000000001";
const target = "b1000000-0000-4000-8000-000000000002";
const other = "b1000000-0000-4000-8000-000000000003";
const ids = [blocker, target, other];

const cleanup = async () => {
  await sql`DELETE FROM user_blocks WHERE blocker_id = ANY(${ids}::uuid[]) OR blocked_id = ANY(${ids}::uuid[])`;
  await sql`DELETE FROM users WHERE id = ANY(${ids}::uuid[])`;
};

before(async () => {
  if (!dbReachable) return;
  await cleanup();
  await sql`INSERT INTO users (id, firebase_uid, display_name) VALUES
    (${blocker}, 'block-list-a', 'Blocker A'),
    (${target}, 'block-list-b', 'Target B'),
    (${other}, 'block-list-c', 'Other C')`;
});

after(async () => {
  if (!dbReachable) return;
  await cleanup();
  if (sql.end) await sql.end();
});

test("block list only returns outgoing relationships for the requested owner", { skip: !dbReachable && "test database unavailable" }, async () => {
  await sql`INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (${blocker}, ${target}), (${other}, ${blocker})`;
  const blocks = await listMyBlocks(blocker);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].userId, target);
  assert.equal(blocks[0].displayName, "Target B");
});

test("unblock cannot delete the other user's relationship", { skip: !dbReachable && "test database unavailable" }, async () => {
  await sql`INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (${other}, ${blocker})`;
  await removeBlock(blocker, other);
  const remaining = await sql`SELECT 1 FROM user_blocks WHERE blocker_id = ${other} AND blocked_id = ${blocker}`;
  assert.equal(remaining.length, 1);
});

test("unblock removes the authenticated owner's own relationship", { skip: !dbReachable && "test database unavailable" }, async () => {
  await sql`INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (${blocker}, ${target})`;
  await removeBlock(blocker, target);
  const remaining = await sql`SELECT 1 FROM user_blocks WHERE blocker_id = ${blocker} AND blocked_id = ${target}`;
  assert.equal(remaining.length, 0);
});
