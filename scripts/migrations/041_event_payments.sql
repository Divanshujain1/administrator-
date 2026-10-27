-- Module: Event registration payments (Razorpay)
-- Dependency: 039_events, 040_event_registration_details
-- Keeps booking payments (020_payments) untouched — separate table.

ALTER TABLE event_registrations
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'pending';
  -- pending | paid | not_required | failed

-- Backfill: viewers and free events don't need payment
UPDATE event_registrations er
SET payment_status = 'not_required'
FROM events e
WHERE er.event_id = e.id
  AND er.cancelled_at IS NULL
  AND (
    er.role = 'viewer'
    OR COALESCE(e.fee_inr, 0) <= 0
  )
  AND er.payment_status = 'pending';

CREATE TABLE IF NOT EXISTS event_payments (
  id                   UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id      UUID           NOT NULL REFERENCES event_registrations(id) ON DELETE CASCADE,
  razorpay_order_id    VARCHAR(64)    NOT NULL,
  razorpay_payment_id  VARCHAR(64),
  razorpay_signature   TEXT,
  amount               NUMERIC(10, 2) NOT NULL,
  currency             VARCHAR(3)     NOT NULL DEFAULT 'INR',
  status               VARCHAR(20)    NOT NULL DEFAULT 'created',
  created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_payments_registration_id
  ON event_payments(registration_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_event_payments_razorpay_order_id
  ON event_payments(razorpay_order_id);
