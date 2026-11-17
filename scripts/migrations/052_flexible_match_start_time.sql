-- Flexible-time matches may not have a known start time when created.
ALTER TABLE matches
  ALTER COLUMN start_time DROP NOT NULL;
