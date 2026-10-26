-- PACEE Community: group-to-group merger proposals.
-- This records dual-admin approval only; it does not merge memberships or delete groups.

CREATE TABLE IF NOT EXISTS group_merge_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  target_group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  proposed_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_approved_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  target_decided_at TIMESTAMPTZ,
  CONSTRAINT group_merge_distinct_groups CHECK (source_group_id <> target_group_id)
);

CREATE INDEX IF NOT EXISTS idx_group_merge_source
  ON group_merge_requests(source_group_id, status);
CREATE INDEX IF NOT EXISTS idx_group_merge_target
  ON group_merge_requests(target_group_id, status);
CREATE INDEX IF NOT EXISTS idx_group_merge_proposed_by
  ON group_merge_requests(proposed_by);

-- Avoid duplicate live proposals for the same ordered pair.
CREATE UNIQUE INDEX IF NOT EXISTS uq_group_merge_live_pair
  ON group_merge_requests(source_group_id, target_group_id)
  WHERE status IN ('pending', 'approved');
