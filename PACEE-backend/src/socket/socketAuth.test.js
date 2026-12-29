import { test } from "node:test";
import assert from "node:assert/strict";
import { createSocketAuthMiddleware } from "./socketAuth.js";

const runMiddleware = (middleware, socket) => new Promise((resolve) => {
  middleware(socket, (error) => resolve(error ?? null));
});

test("socket authentication rejects missing and invalid Firebase tokens", async () => {
  const middleware = createSocketAuthMiddleware({
    verifyToken: async () => { throw new Error("invalid"); },
    resolveUserId: async () => "internal-user",
  });
  assert.equal((await runMiddleware(middleware, { handshake: { auth: {} } }))?.message, "Authentication token required");
  assert.equal((await runMiddleware(middleware, { handshake: { auth: { token: "bad" } } }))?.message, "Invalid or expired token");
});

test("socket identity comes only from verified token and server lookup", async () => {
  let resolvedUid;
  const socket = { handshake: { auth: { token: "verified-token", userId: "forged-user" } } };
  const middleware = createSocketAuthMiddleware({
    verifyToken: async (token) => {
      assert.equal(token, "verified-token");
      return { uid: "firebase-user" };
    },
    resolveUserId: async (uid) => {
      resolvedUid = uid;
      return "database-user";
    },
  });

  assert.equal(await runMiddleware(middleware, socket), null);
  assert.equal(resolvedUid, "firebase-user");
  assert.equal(socket.userId, "database-user");
  assert.equal(socket.firebaseUid, "firebase-user");
});

test("socket authentication rejects verified accounts without an application user", async () => {
  const middleware = createSocketAuthMiddleware({
    verifyToken: async () => ({ uid: "firebase-user" }),
    resolveUserId: async () => null,
  });
  assert.equal((await runMiddleware(middleware, { handshake: { auth: { token: "valid" } } }))?.message, "User not found");
});
