import assert from "node:assert/strict";
import test from "node:test";
import router from "./discover.routes.js";
import { listSessionPlayers } from "../controllers/discover.controller.js";

test("session discovery route matches the frontend POST path", () => {
  const route = router.stack.find((layer) => layer.route?.path === "/players/session");
  assert.equal(route?.route.methods.post, true);
});

test("session discovery rejects invalid coordinates before querying", async () => {
  const response = {
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await listSessionPlayers({ body: { city: "Pune", lat: 91, lng: 73.856 } }, response);
  assert.equal(response.statusCode, 400);
  assert.match(response.body.error, /coordinates/);
});
