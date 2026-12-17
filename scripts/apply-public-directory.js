// Apply only the public directory migration to the designated fresh-test database.
// The normal migration runner replays every migration and is inappropriate here.
import "dotenv/config";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pg from "pg";

if (process.env.ALLOW_PUBLIC_DIRECTORY_WRITE !== "1") {
  throw new Error("Set ALLOW_PUBLIC_DIRECTORY_WRITE=1 to apply the directory migration.");
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
if (
  new URL(process.env.DATABASE_URL).hostname !==
  "ep-lively-pine-bdvdyte2-pooler.c-8.us-east-2.aws.neon.tech"
) {
  throw new Error("This command is restricted to the PACEE fresh-test database.");
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
const migrations = ["053_public_venue_directory.sql", "054_pune_public_venue_directory.sql"].map(
  (name) => readFileSync(fileURLToPath(new URL(`./migrations/${name}`, import.meta.url)), "utf8"),
);
await client.connect();
try {
  await client.query("BEGIN");
  for (const migration of migrations) await client.query(migration);
  const { rows } = await client.query("SELECT count(*)::int AS count FROM public_venue_directory");
  await client.query("COMMIT");
  console.log(
    `Public directory ready: ${rows[0].count} place(s), including sourced Pune listings.`,
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
