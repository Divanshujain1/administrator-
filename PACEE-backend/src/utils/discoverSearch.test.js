import { test } from "node:test";
import assert from "node:assert/strict";
import {
  escapeDiscoverSearchPattern,
  normalizeDiscoverSearchQuery,
} from "./discoverSearch.js";

test("Discover search trims and normalizes whitespace", () => {
  assert.deepEqual(normalizeDiscoverSearchQuery("  Pune   Badminton "), {
    query: "Pune Badminton",
    error: null,
  });
});

test("Discover search rejects non-text, empty, short, long, and control-character queries", () => {
  assert.equal(normalizeDiscoverSearchQuery(undefined).error, "Search query must be text");
  assert.equal(normalizeDiscoverSearchQuery(" ").error, "Search query must contain at least 2 characters");
  assert.equal(normalizeDiscoverSearchQuery("a").error, "Search query must contain at least 2 characters");
  assert.equal(normalizeDiscoverSearchQuery("x".repeat(61)).error, "Search query cannot exceed 60 characters");
  assert.equal(normalizeDiscoverSearchQuery("ab\u0000cd").error, "Search query contains invalid characters");
});

test("Discover search escapes LIKE wildcard characters as literal input", () => {
  assert.equal(escapeDiscoverSearchPattern("50%_\\"), "50\\%\\_\\\\");
});
