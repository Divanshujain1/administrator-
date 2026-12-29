import { canAccessMatchRealtime } from "../services/matches.service.js";
import { allowSocketEvent } from "./socketRateLimit.js";
import { isSocketUuid } from "./socketPayload.js";

/**
 * Socket.IO handler for match-related real-time events.
 *
 * Events emitted (server → client):
 *   match:join-request     → sent to match creator when someone requests to join
 *   match:request-accepted → sent to requester when creator accepts
 *   match:request-rejected → sent to requester when creator rejects
 *   match:cancelled        → sent to all accepted players when creator cancels
 *   match:full             → sent to match creator when match reaches max players
 *
 * Note: These events are emitted from the REST controller (matches.controller.js)
 * using getIO(). This handler file registers any client-side socket listeners
 * related to matches (e.g., joining a match room for live updates).
 */
export const registerMatchHandlers = (
  io,
  socket,
  { canAccessMatch = canAccessMatchRealtime } = {},
) => {
  /**
   * Client can join a match-specific room to receive live updates
   * about that match (e.g., new join requests, player count changes).
   */
  socket.on("match:subscribe", async (matchId, callback) => {
    if (!isSocketUuid(matchId)) {
      if (typeof callback === "function") callback({ error: "Not authorized for this match" });
      return;
    }
    if (!allowSocketEvent(`${socket.userId}:match_subscribe`, 30, 10_000)) {
      if (typeof callback === "function") callback({ error: "Too many room subscriptions" });
      return;
    }
    try {
      if (!(await canAccessMatch(matchId, socket.userId))) {
        if (typeof callback === "function") callback({ error: "Not authorized for this match" });
        return;
      }
      socket.join(`match:${matchId}`);
      if (typeof callback === "function") callback({ success: true });
    } catch (err) {
      console.error("match:subscribe error:", err.message);
      if (typeof callback === "function") callback({ error: "Unable to subscribe to this match" });
    }
  });

  /**
   * Client can leave a match-specific room.
   */
  socket.on("match:unsubscribe", (matchId) => {
    if (matchId) {
      socket.leave(`match:${matchId}`);
    }
  });
};

