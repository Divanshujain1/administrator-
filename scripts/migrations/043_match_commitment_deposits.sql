
-- 042_match_commitment_deposits.sql
-- PAC-001: Match commitment deposits.
--
-- The player commitment deposit is fixed at INR 30.
-- It is separate from matches.deposit_amount, which is organiser-configured.
-- Booking payments and event_payments remain unchanged.

CREATE TABLE IF NOT EXISTS match_commitment_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  match_id UUID NOT NULL
    REFERENCES matches(id) ON DELETE RESTRICT,

  user_id UUID NOT NULL
    REFERENCES users(id) ON DELETE RESTRICT,

  join_request_id UUID
    REFERENCES match_join_requests(id) ON DELETE SET NULL,

  amount_paise INTEGER NOT NULL DEFAULT 3000
    CHECK (amount_paise = 3000),

  currency VARCHAR(3) NOT NULL DEFAULT 'INR'
    CHECK (currency = 'INR'),

  razorpay_order_id VARCHAR(64) NOT NULL UNIQUE,
  razorpay_payment_id VARCHAR(64) UNIQUE,
  razorpay_signature TEXT,

  payment_status VARCHAR(20) NOT NULL DEFAULT 'created'
    CHECK (
      payment_status IN (
        'created',
        'paid',
        'failed'
      )
    ),

  settlement_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (
      settlement_status IN (
        'pending',
        'refund_pending',
        'refunded',
        'forfeited',
        'refund_failed',
        'not_applicable'
      )
    ),

  razorpay_refund_id VARCHAR(64) UNIQUE,
  refund_attempts INTEGER NOT NULL DEFAULT 0
    CHECK (refund_attempts >= 0),

  paid_at TIMESTAMPTZ,
  settlement_started_at TIMESTAMPTZ,
  settled_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT match_commitment_payment_user_match_unique
    UNIQUE (match_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_match_commitment_payments_user
  ON match_commitment_payments(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_commitment_payments_match
  ON match_commitment_payments(match_id, payment_status);

CREATE INDEX IF NOT EXISTS idx_match_commitment_payments_settlement
  ON match_commitment_payments(settlement_status, paid_at)
  WHERE payment_status = 'paid';

CREATE INDEX IF NOT EXISTS idx_match_commitment_payments_join_request
  ON match_commitment_payments(join_request_id)
  WHERE join_request_id IS NOT NULL;
