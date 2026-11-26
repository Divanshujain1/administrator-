-- Record the destination of a completed community group merger.
-- Merged source groups remain available for merger history but are hidden
-- from active group discovery and membership lists.
ALTER TABLE groups
  ADD COLUMN IF NOT EXISTS merged_into_group_id UUID
  REFERENCES groups(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_groups_merged_into
  ON groups(merged_into_group_id)
  WHERE merged_into_group_id IS NOT NULL;
