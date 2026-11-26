-- Persist profiles presented in Discover per viewer so refreshes and devices
-- share the same history. A profile becomes eligible again when its swipe is undone.
CREATE TABLE IF NOT EXISTS player_discoveries (
  viewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (viewer_id, candidate_id),
  CHECK (viewer_id <> candidate_id)
);

CREATE INDEX IF NOT EXISTS idx_player_discoveries_candidate
  ON player_discoveries(candidate_id);
