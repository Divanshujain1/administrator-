-- Preserve completed group merger history and prevent duplicate active
-- recurring schedules without rewriting or deleting existing records.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'groups'::regclass
      AND conname = 'groups_merged_into_group_id_fkey'
      AND confdeltype <> 'r'
  ) THEN
    ALTER TABLE groups DROP CONSTRAINT groups_merged_into_group_id_fkey;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'groups'::regclass
      AND conname = 'groups_merged_into_group_id_fkey'
  ) THEN
    ALTER TABLE groups
      ADD CONSTRAINT groups_merged_into_group_id_fkey
      FOREIGN KEY (merged_into_group_id) REFERENCES groups(id) ON DELETE RESTRICT;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION prevent_delete_of_merged_group()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.merged_into_group_id IS NOT NULL THEN
    RAISE EXCEPTION 'MERGED_GROUP_HISTORY_PRESERVED'
      USING ERRCODE = '23001';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_delete_of_merged_group ON groups;
CREATE TRIGGER trg_prevent_delete_of_merged_group
BEFORE DELETE ON groups
FOR EACH ROW
EXECUTE FUNCTION prevent_delete_of_merged_group();

CREATE OR REPLACE FUNCTION prevent_duplicate_active_group_session()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.is_active THEN
    -- Serialize schedule checks within a group so concurrent inserts cannot
    -- both pass the duplicate check. Existing duplicate rows are left intact.
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW.group_id::text, 0));

    IF EXISTS (
      SELECT 1
      FROM group_recurring_sessions existing
      WHERE existing.group_id = NEW.group_id
        AND existing.is_active
        AND existing.id <> NEW.id
        AND existing.day_of_week = NEW.day_of_week
        AND existing.start_time = NEW.start_time
        AND existing.end_time = NEW.end_time
        AND NULLIF(BTRIM(existing.location_text), '')
          IS NOT DISTINCT FROM NULLIF(BTRIM(NEW.location_text), '')
        AND existing.starts_on = NEW.starts_on
        AND existing.ends_on IS NOT DISTINCT FROM NEW.ends_on
    ) THEN
      RAISE EXCEPTION 'DUPLICATE_SESSION_SCHEDULE'
        USING ERRCODE = '23505', CONSTRAINT = 'uq_group_recurring_session_schedule';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_duplicate_active_group_session
  ON group_recurring_sessions;
CREATE TRIGGER trg_prevent_duplicate_active_group_session
BEFORE INSERT OR UPDATE OF group_id, day_of_week, start_time, end_time,
  location_text, starts_on, ends_on, is_active
ON group_recurring_sessions
FOR EACH ROW
EXECUTE FUNCTION prevent_duplicate_active_group_session();
