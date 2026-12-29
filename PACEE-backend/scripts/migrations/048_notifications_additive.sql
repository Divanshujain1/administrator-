-- Additive notification metadata. Existing columns and API semantics remain intact.
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS category VARCHAR(30),
  ADD COLUMN IF NOT EXISTS priority VARCHAR(10) NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS deep_link TEXT,
  ADD COLUMN IF NOT EXISTS dedupe_key TEXT,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS seen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS bundle_key TEXT,
  ADD COLUMN IF NOT EXISTS bundled_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

UPDATE notifications SET read_at = created_at WHERE is_read = TRUE AND read_at IS NULL;
UPDATE notifications SET category = 'general' WHERE category IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created_desc ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread_active ON notifications(user_id) WHERE is_read = FALSE AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_user_dedupe ON notifications(user_id, dedupe_key) WHERE dedupe_key IS NOT NULL;
