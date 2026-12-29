-- Weekly group sessions and per-occurrence member RSVPs.
-- Apply through the normal migration process; this file has not been executed.

CREATE TABLE IF NOT EXISTS group_recurring_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL CHECK (end_time > start_time),
  location_text TEXT,
  starts_on DATE NOT NULL,
  ends_on DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);

CREATE INDEX IF NOT EXISTS idx_group_recurring_sessions_group_active
  ON group_recurring_sessions(group_id, is_active, day_of_week);

CREATE TABLE IF NOT EXISTS group_session_rsvps (
  session_id UUID NOT NULL REFERENCES group_recurring_sessions(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(8) NOT NULL CHECK (status IN ('yes', 'maybe', 'no')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, session_date, user_id)
);

CREATE INDEX IF NOT EXISTS idx_group_session_rsvps_occurrence
  ON group_session_rsvps(session_id, session_date, status);

CREATE TABLE IF NOT EXISTS group_session_cancellations (
  session_id UUID NOT NULL REFERENCES group_recurring_sessions(id) ON DELETE CASCADE,
  session_date DATE NOT NULL,
  cancelled_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (session_id, session_date)
);

-- Reversal, if ever needed after confirming no session data depends on it:
-- DROP TABLE IF EXISTS group_session_cancellations;
-- DROP TABLE IF EXISTS group_session_rsvps;
-- DROP TABLE IF EXISTS group_recurring_sessions;
