-- Organizer-configured Play match deposits are separate from weekly
-- match_commitment_payments (whose fixed INR 30 constraint remains unchanged).
CREATE TABLE IF NOT EXISTS match_deposit_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  join_request_id UUID REFERENCES match_join_requests(id) ON DELETE SET NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  razorpay_order_id VARCHAR(64) UNIQUE,
  razorpay_payment_id VARCHAR(64) UNIQUE,
  razorpay_signature TEXT,
  razorpay_refund_id VARCHAR(64) UNIQUE,
  payment_status VARCHAR(20) NOT NULL DEFAULT 'creating'
    CHECK (payment_status IN ('creating', 'created', 'paid', 'failed')),
  refund_status VARCHAR(20) NOT NULL DEFAULT 'not_requested'
    CHECK (refund_status IN ('not_requested', 'processing', 'pending', 'refunded', 'failed')),
  refund_attempts INTEGER NOT NULL DEFAULT 0 CHECK (refund_attempts >= 0),
  order_expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT match_deposit_payment_user_match_unique UNIQUE (match_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_match_deposit_payments_user
  ON match_deposit_payments(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_deposit_payments_join_request
  ON match_deposit_payments(join_request_id)
  WHERE join_request_id IS NOT NULL;
