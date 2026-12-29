import { sql } from "../config/db.js";

const safeErrorDetails = (error) => ({
  name:
    typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,63}$/.test(error.name)
      ? error.name
      : "Error",
  code:
    typeof error?.code === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(error.code)
      ? error.code
      : undefined,
});

export const createHealthHandler = ({
  checkDatabase = () => sql`SELECT 1`,
  logger = console.error,
  uptime = () => process.uptime(),
  now = () => Date.now(),
} = {}) =>
  async (req, res) => {
    const health = {
      message: "Welcome to PACEE API!",
      liveness: { status: "alive", uptime: `${Math.floor(uptime())}s` },
      readiness: { status: "ready" },
      database: { status: "unknown" },
      timestamp: new Date(now()).toISOString(),
    };

    try {
      const start = now();
      await checkDatabase();
      health.database = { status: "connected", latencyMs: now() - start };
    } catch (error) {
      health.readiness.status = "not_ready";
      health.database = { status: "disconnected", error: "Database unavailable" };
      logger(`[${req.id || "no-request-id"}] Health database readiness check failed`,
        safeErrorDetails(error));
    }

    const statusCode = health.readiness.status === "ready" ? 200 : 503;
    return res.status(statusCode).json(health);
  };

export const healthHandler = createHealthHandler();
