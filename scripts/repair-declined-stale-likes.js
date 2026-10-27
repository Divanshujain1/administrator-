#!/usr/bin/env node
/**
 * One-time repair: delete requester→recipient like/superlike rows left behind
 * after connection_requests were declined.
 *
 * Usage:
 *   node scripts/repair-declined-stale-likes.js           # dry-run (default)
 *   node scripts/repair-declined-stale-likes.js --dry-run
 *   node scripts/repair-declined-stale-likes.js --apply
 *
 * Requires DATABASE_URL. Does not run as part of run-migrations.js.
 */
import dotenv from "dotenv";
import { sql } from "../src/config/db.js";

dotenv.config();

const apply = process.argv.includes("--apply");
const dryRun = !apply;

const preview = async () => {
  const [row] = await sql`
    SELECT COUNT(*)::int AS count
    FROM player_swipes ps
    JOIN connection_requests cr
      ON cr.requester_id = ps.swiper_id
     AND cr.recipient_id = ps.swipee_id
     AND cr.status = 'declined'
    WHERE ps.direction IN ('like', 'superlike')
  `;
  return row?.count ?? 0;
};

const run = async () => {
  const count = await preview();
  console.log(`Stale declined positive swipes: ${count}`);

  if (dryRun) {
    console.log("Dry-run only. Re-run with --apply to delete these rows.");
    return;
  }

  if (count === 0) {
    console.log("Nothing to repair.");
    return;
  }

  await sql.transaction([
    sql`
      DELETE FROM player_swipes ps
      USING connection_requests cr
      WHERE cr.requester_id = ps.swiper_id
        AND cr.recipient_id = ps.swipee_id
        AND cr.status = 'declined'
        AND ps.direction IN ('like', 'superlike')
    `,
  ]);

  const remaining = await preview();
  console.log(`Deleted. Remaining stale rows: ${remaining}`);
};

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (typeof sql.end === "function") await sql.end();
  });
