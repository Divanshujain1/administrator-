import { sql } from "../config/db.js";
import { getIO } from "../config/socket.js";
import { presentNotification } from "../utils/notificationPresenter.js";
import { expireOffers } from "../services/matchToMatchMerge.service.js";

const BATCH_SIZE = 25;
const RETRY_MS = 5000;
const MAX_ATTEMPTS = Math.max(1, Number.parseInt(process.env.NOTIFICATION_OUTBOX_MAX_ATTEMPTS || "8", 10));
const LEASE_SECONDS = 60;
const DEAD_LETTER_PREFIX = "DEAD_LETTER:";
let running = false;
let emitter = (io, userId, payload) => io.to(`user:${userId}`).emit("notification:new", payload);
let clock = () => new Date();

export const notificationRetryDelayMs = (attempt, baseMs = 5000, capMs = 3600000) =>
  Math.min(capMs, baseMs * 2 ** Math.max(0, attempt - 1));

export const configureNotificationWorker = ({ emit, now } = {}) => {
  if (emit) emitter = emit;
  if (now) clock = now;
};

const claimOne = async () => {
  const rows = await sql`
    WITH candidate AS (
      SELECT id FROM notification_outbox
      WHERE processed_at IS NULL AND attempts < ${MAX_ATTEMPTS} AND available_at <= NOW()
      ORDER BY available_at, id FOR UPDATE SKIP LOCKED LIMIT 1
    )
    UPDATE notification_outbox o
    SET available_at = NOW() + (${LEASE_SECONDS} * INTERVAL '1 second'), attempts = attempts + 1
    FROM candidate c WHERE o.id = c.id
    RETURNING o.*
  `;
  return rows[0] ?? null;
};

const markDeadLetters = async () => sql`
  UPDATE notification_outbox
  SET processed_at = NOW(), dead_letter_at = NOW(), last_error = ${DEAD_LETTER_PREFIX + " retry limit reached"}
  WHERE processed_at IS NULL AND attempts >= ${MAX_ATTEMPTS} AND available_at <= NOW()
  RETURNING id, recipient_id, type
`;

const recordFailure = async (row, error) => {
  const dead = row.attempts >= MAX_ATTEMPTS;
  const delay = notificationRetryDelayMs(row.attempts);
  const lastError = `${dead ? DEAD_LETTER_PREFIX : "retry:"}${String(error?.code ?? "delivery_failed").slice(0, 80)}`;
  await sql`
    UPDATE notification_outbox
    SET processed_at = CASE WHEN ${dead} THEN NOW() ELSE NULL END,
        dead_letter_at = CASE WHEN ${dead} THEN NOW() ELSE NULL END,
        available_at = CASE WHEN ${dead} THEN available_at ELSE NOW() + (${delay} * INTERVAL '1 millisecond') END,
        last_error = ${lastError}
    WHERE id = ${row.id} AND processed_at IS NULL
  `;
  console.error(JSON.stringify({ event: dead ? "notification_dead_lettered" : "notification_delivery_retry", outboxId: row.id, type: row.type, userId: row.recipient_id, attempt: row.attempts, code: String(error?.code ?? "UNKNOWN").slice(0, 40) }));
};

export const processOutboxRecord = async (row, { io = getIO(), emit = emitter } = {}) => {
  try {
    const persisted = await sql`
      INSERT INTO notifications (user_id, type, title, message, reference_id, reference_type, actor_id, event_key, category, priority, data, deep_link, expires_at, dedupe_key)
      VALUES (${row.recipient_id}, ${row.type}, ${row.title}, ${row.message}, ${row.reference_id}, ${row.reference_type}, ${row.actor_id}, ${row.event_key}, ${row.category}, ${row.priority}, ${JSON.stringify(row.data ?? {})}::jsonb, ${row.deep_link}, ${row.expires_at}, ${row.dedupe_key})
      ON CONFLICT (event_key) WHERE event_key IS NOT NULL DO NOTHING
      RETURNING *
    `;
    let notification = persisted[0];
    if (!notification) {
      const existing = await sql`SELECT * FROM notifications WHERE event_key = ${row.event_key} LIMIT 1`;
      notification = existing[0];
    }
    if (!notification) throw Object.assign(new Error("Notification persistence returned no row"), { code: "persist_empty" });
    if (io) await emit(io, row.recipient_id, presentNotification(notification));
    await sql`UPDATE notification_outbox SET processed_at = NOW(), last_error = NULL WHERE id = ${row.id} AND processed_at IS NULL`;
    return true;
  } catch (error) {
    await recordFailure(row, error);
    return false;
  }
};

export const drainNotificationOutbox = async () => {
  await expireOffers();
  const dead = await markDeadLetters();
  for (const row of dead) console.error(JSON.stringify({ event: "notification_dead_lettered", outboxId: row.id, type: row.type, userId: row.recipient_id }));
  let delivered = 0;
  for (let i = 0; i < BATCH_SIZE; i += 1) {
    const row = await claimOne();
    if (!row) break;
    if (await processOutboxRecord(row)) delivered += 1;
  }
  return delivered;
};

export const startNotificationOutboxWorker = () => {
  const poll = async () => {
    if (running) return;
    running = true;
    try { await drainNotificationOutbox(); }
    catch (error) { console.error(JSON.stringify({ event: "notification_worker_failure", code: String(error?.code ?? "UNKNOWN").slice(0, 40) })); }
    finally { running = false; }
  };
  const timer = setInterval(poll, RETRY_MS);
  timer.unref?.();
  void poll();
  return timer;
};
