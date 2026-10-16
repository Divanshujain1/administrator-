-- Module: Events — registrant details on event_registrations
-- Dependency: 039_events

ALTER TABLE event_registrations
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS consent_accepted BOOLEAN NOT NULL DEFAULT false;

-- Existing rows (if any) stay nullable for name/phone; new inserts require them at the app layer.
COMMENT ON COLUMN event_registrations.full_name IS 'Registrant display name at signup time';
COMMENT ON COLUMN event_registrations.phone IS 'Contact phone at signup time';
COMMENT ON COLUMN event_registrations.email IS 'Optional contact email at signup time';
COMMENT ON COLUMN event_registrations.emergency_contact IS 'Optional emergency contact';
COMMENT ON COLUMN event_registrations.notes IS 'Optional notes for the organiser';
COMMENT ON COLUMN event_registrations.consent_accepted IS 'Player accepted event rules / PACEE terms at signup';
