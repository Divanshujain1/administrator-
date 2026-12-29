import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
import { createPgSql } from "./pgSql.js";

dotenv.config();

if (process.env.NODE_ENV === "test" && !process.env.TEST_DATABASE_URL) {
  throw new Error("NODE_ENV=test requires an isolated TEST_DATABASE_URL");
}

const connectionString = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;

// Neon's driver is HTTP-only and can only reach Neon-hosted Postgres, never
// a plain local/CI/disposable instance — so a non-Neon DATABASE_URL (e.g. a
// Docker Postgres used for tests) falls back to a real pg-backed client with
// the same tagged-template interface, instead of failing to connect.
const isNeonHost = /\.neon\.tech/i.test(connectionString || "");

if (process.env.TEST_DATABASE_URL && isNeonHost) {
  throw new Error("TEST_DATABASE_URL must point to an isolated non-production PostgreSQL instance");
}

export const sql = isNeonHost
  ? neon(connectionString)
  : createPgSql(connectionString);
