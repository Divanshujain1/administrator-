import { sql } from "../config/db.js";
import { getIO } from "../config/socket.js";
import { presentNotification } from "../utils/notificationPresenter.js";
import { expireOffers } from "../services/matchToMatchMerge.service.js";

const BATCH_SIZE = 25;
const RETRY_MS = 5000;
let running = false;

export const drainNotificationOutbox = async () => {
  await expireOffers();
  const rows = await sql`
    WITH claimed AS MATERIALIZED (
      SELECT * FROM notification_outbox
      WHERE processed_at IS NULL AND available_at <= NOW()
      ORDER BY id
      FOR UPDATE SKIP LOCKED
      LIMIT ${BATCH_SIZE}
    ), persisted AS (
      INSERT INTO notifications (
        user_id, type, title, message, reference_id, reference_type, actor_id, event_key
      )
      SELECT recipient_id, type, title, message, reference_id, reference_type, actor_id, event_key
      FROM claimed
      ON CONFLICT (event_key) WHERE event_key IS NOT NULL DO UPDATE SET event_key = EXCLUDED.event_key
      RETURNING *
    ), marked AS (
      UPDATE notification_outbox o
      SET processed_at = NOW(), attempts = attempts + 1, last_error = NULL
      FROM claimed c
      WHERE o.id = c.id
      RETURNING o.id
    )
    SELECT p.* FROM persisted p
  `;

  const io = getIO();
  if (io) {
    for (const row of rows) {
      io.to(`user:${row.user_id}`).emit("notification:new", presentNotification(row));
    }
  }
  return rows.length;
};

export const startNotificationOutboxWorker = () => {
  const poll = async () => {
    if (running) return;
    running = true;
    try {
      await drainNotificationOutbox();
    } catch {
      try {
        await sql`
          UPDATE notification_outbox
          SET attempts = attempts + 1,
              available_at = NOW() + LEAST(INTERVAL '5 minutes',
                INTERVAL '5 seconds' * power(2, LEAST(attempts, 6))),
              last_error = 'notification worker retry'
          WHERE processed_at IS NULL AND available_at <= NOW()
        `;
      } catch {
        // The next poll retries if the database recovers.
      }
    } finally {
      running = false;
    }
  };

  const timer = setInterval(poll, RETRY_MS);
  timer.unref?.();
  void poll();
  return timer;
};
