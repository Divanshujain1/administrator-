/** Build an authentication middleware around the server-owned identity lookup. */
export const createSocketAuthMiddleware = ({ verifyToken, resolveUserId }) =>
  async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || !token.trim()) {
      return next(new Error("Authentication token required"));
    }

    try {
      const decoded = await verifyToken(token);
      if (typeof decoded?.uid !== "string" || !decoded.uid) {
        return next(new Error("Invalid or expired token"));
      }
      const userId = await resolveUserId(decoded.uid);
      if (!userId) return next(new Error("User not found"));

      socket.userId = userId;
      socket.firebaseUid = decoded.uid;
      return next();
    } catch {
      console.error("Socket authentication failed");
      return next(new Error("Invalid or expired token"));
    }
  };
